
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { MultiSelect, MultiSelectChangeEvent } from "primereact/multiselect";
import ExportRoutesExcel, { type RouteForExport } from "./ExportRoutesExcel";

import GoogleMapComponent from "./GoogleMapComponent";
import OrderListPanel from "./OrderListPanel";
import OptimizedRoutesPanel from "./OptimizedRoutesPanel";
import { useNavigate } from "react-router-dom";
import ApiConstant from "../../constants/api.constants";
import { SplitIcon, UnsplitIcon } from "./Icons";

import orderServices from "../../services/orders/orderservice";
import routeCodeServices from "../../services/route-codes/routecode.service";
import { Tag } from "primereact/tag";
import { Toast } from "primereact/toast";
import type { PolygonManagerHandle } from "./PolygonManager";

export interface OrderLocation {
  lat: number;
  lng: number;
  orderId: string;
  customerName: string;
  amount: number;
  taxableAmount?: number;
  createdAt?: Date | null;
  primaryContactNbr?: string | null;
  orderNo?: string | null;
}

type AgeBucketKey = "new" | "recent" | "old";
const AGE_BUCKETS: { key: AgeBucketKey; label: string; color: string }[] = [
  { key: "new", label: "≤ 3 days", color: "#2e7d32" },
  { key: "recent", label: "4–7 days ", color: "#ff9800" },
  { key: "old", label: "≥ 8 days", color: "#d32f2f" },
];

function pinSvgUrl(color: string): string {
  const svg = `
    <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
            fill="${color}" stroke="white" stroke-width="1.5"/>
      <circle cx="12" cy="9" r="2.5" fill="white"/>
    </svg>
  `;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

const OrderLocations: React.FC = () => {
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [toDate, setToDate] = useState<Date | null>(null);
  const [mappedOrders, setMappedOrders] = useState<OrderLocation[]>([]);
  const [totalMissingGPS, setTotalMissingGPS] = useState<number>(0);
  const [routeCodeOptions, setRouteCodeOptions] = useState<any[]>([]);
  const [selectedRouteCodes, setSelectedRouteCodes] = useState<number[]>([]);
  const [routesForExport, setRoutesForExport] = useState<RouteForExport[]>([]);
  const [splitView, setSplitView] = useState<boolean>(false);
  const [resizeTick, setResizeTick] = useState(0);

  // NEW: Optimized view pane
  const [optPanelOpen, setOptPanelOpen] = useState<boolean>(false);
  const [optimizedDrivers, setOptimizedDrivers] = useState<
    { driverId: number; driverName: string; orderCount: number;totalDistanceKm: number; totalTaxableAmount: number; }[]
  >([]);
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);

  const [hiddenOrderIds, setHiddenOrderIds] = useState<Set<string>>(new Set());
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const toastRef = useRef<Toast>(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  // Expose reverse API from PolygonManager via GoogleMapComponent
  const polyMgrRef = useRef<PolygonManagerHandle>(null);

  const visibleOrders = useMemo(
    () => mappedOrders.filter((o) => !hiddenOrderIds.has(o.orderId)),
    [mappedOrders, hiddenOrderIds]
  );

  const getAgeBucketCounts = useCallback(() => {
    const now = new Date();
    return visibleOrders.reduce(
      (acc, order) => {
        if (!order.createdAt) return acc;
        const ageInDays = Math.floor((now.getTime() - order.createdAt.getTime()) / (1000 * 60 * 60 * 24));
        if (ageInDays <= 3) acc.new++;
        else if (ageInDays >= 4 && ageInDays <= 7) acc.recent++;
        else if (ageInDays >= 8) acc.old++;
        return acc;
      },
      { new: 0, recent: 0, old: 0 }
    );
  }, [visibleOrders]);

  const ageBucketCounts = useMemo(() => getAgeBucketCounts(), [getAgeBucketCounts]);

  // Save to API (unchanged)
  const handleSaveToApi = useCallback(async () => {
    if (!routesForExport.length) {
      toastRef.current?.show({
        severity: "warn",
        summary: "Nothing to save",
        detail: "No routes/orders to send.",
        life: 2500,
      });
      return;
    }

    const payload = routesForExport.flatMap((r) =>
      (r.ordersInRoute ?? []).map((o) => ({
        orderID: Number(o.orderId) || 0,
        primaryContactNumber: (r.phonenumber ?? "").trim(),
        sequenceNo: Number(o.sequence ?? 0),
      }))
    );

    if (!payload.length) {
      toastRef.current?.show({
        severity: "warn",
        summary: "Nothing to save",
        detail: "No orders present in routes.",
        life: 2500,
      });
      return;
    }

    console.log("Saving payload:", payload);

    try {
      setSaving(true);
      const response = await orderServices.importDriverList1(payload);
      console.log("API response:", response);

      if (response?.isSuccess) {
        toastRef.current?.show({
          severity: "success",
          summary: "Saved",
          detail: response.message || "Delivery info saved successfully.",
          life: 3500,
        });
      } else {
        toastRef.current?.show({
          severity: "error",
          summary: "Save failed",
          detail: response?.message || "Failed to save delivery info.",
          life: 6000,
        });
      }
    } catch (err: any) {
      console.error("Save to API failed:", err);
      const detail =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Something went wrong.";
      toastRef.current?.show({
        severity: "error",
        summary: "Save failed",
        detail,
        life: 6000,
      });
    } finally {
      setSaving(false);
    }
  }, [routesForExport]);

  // Helpers
  const formatDateInIST = useCallback((date: Date): string => {
    const tzOffsetMs = date.getTimezoneOffset() * 60 * 1000;
    const istDate = new Date(date.getTime() - tzOffsetMs);
    return istDate.toISOString().split("T")[0];
  }, []);

  const getLast30DaysRange = (): { from: Date; to: Date } => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - 30);
    return { from, to };
  };

  const pickCreatedAt = (order: any): Date | null => {
    const raw = order.createdAt ?? order.createdDate ?? order.orderDate ?? order.date ?? null;
    if (!raw) return null;
    try {
      if (typeof raw === "number") return new Date(raw > 1e12 ? raw : raw * 1000);
      return new Date(raw);
    } catch {
      return null;
    }
  };

  const pickPhone = (order: any): string | null =>
    order.primaryContactNbr ?? order.mobile ?? order.mobileNumber ?? order.phone ?? order.phoneNumber ?? null;

  const pickOrderNo = (order: any): string | null =>
    order.orderNumber ?? order.orderNo ?? order.orderID?.toString?.() ?? null;

  // Fetch
  const fetchOrderIds = useCallback(
    async (routeCodes?: number[], from?: Date, to?: Date) => {
      try {
        const resp: any = await orderServices.getOpenOrdersForMap(
          routeCodes && routeCodes.length > 0 ? routeCodes : undefined,
          from ? formatDateInIST(from) : undefined,
          to ? formatDateInIST(to) : undefined
        );

        const ordersRaw: any[] = Array.isArray(resp) ? resp : resp?.orders ?? [];

        const missingCount: number = Array.isArray(resp)
          ? ordersRaw.reduce((acc, o) => {
              const loc = o.gpsLocation as string | null | undefined;
              return acc + (!loc || !loc.includes(",") ? 1 : 0);
            }, 0)
          : resp?.totalMissingGPS ?? 0;

        const parsed: OrderLocation[] = ordersRaw
          .filter((o) => o.gpsLocation && (o.gpsLocation as string).includes(","))
          .map((o) => {
            const [latStr, lngStr] = (o.gpsLocation as string).split(",");
            return {
              lat: parseFloat(latStr.trim()),
              lng: parseFloat(lngStr.trim()),
              orderId: o.orderID?.toString?.() ?? "",
              customerName: o.userName,
              amount: 0,
              createdAt: pickCreatedAt(o),
              primaryContactNbr: pickPhone(o),
              orderNo: pickOrderNo(o),
              taxableAmount: o.taxableAmount ?? 0,
            };
          });

        setMappedOrders(parsed);
        setTotalMissingGPS(missingCount);

        // clean hidden ids
        setHiddenOrderIds((prev) => {
          const next = new Set(prev);
          const validIds = new Set(parsed.map((x) => x.orderId));
          next.forEach((id) => {
            if (!validIds.has(id)) next.delete(id);
          });
          return next;
        });
      } catch (error) {
        console.error("Error fetching order data:", error);
      }
    },
    [formatDateInIST]
  );

  // Route codes
  useEffect(() => {
    const loadRouteCodes = async () => {
      try {
        const codes = await routeCodeServices.getRouteCodes();
        setRouteCodeOptions(codes || []);
      } catch (error) {
        console.error("Error loading route codes:", error);
      }
    };
    loadRouteCodes();
  }, []);

  // Initial load
  useEffect(() => {
    const { from, to } = getLast30DaysRange();
    setFromDate(from);
    setToDate(to);
    fetchOrderIds(selectedRouteCodes, from, to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchOrderIds]);

  const handleFilter = useCallback(() => {
    if (fromDate && toDate) {
      fetchOrderIds(selectedRouteCodes, fromDate, toDate);
    }
  }, [fromDate, toDate, selectedRouteCodes, fetchOrderIds]);

  const handleRouteCodeChange = (e: MultiSelectChangeEvent) => {
    setSelectedRouteCodes(e.value as number[]);
  };

  const handleReset = useCallback(() => {
    const { from, to } = getLast30DaysRange();
    setFromDate(from);
    setToDate(to);
    setSelectedRouteCodes([]);
    setHiddenOrderIds(new Set());
    fetchOrderIds([], from, to);
    window.location.reload();
  }, [fetchOrderIds]);

  const toggleOrderVisibility = (orderId: string, show: boolean) => {
    setHiddenOrderIds((prev) => {
      const next = new Set(prev);
      if (show) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const showAllOnMap = () => setHiddenOrderIds(new Set());

  // Resize map when right panel toggles
  useEffect(() => {
    setResizeTick((t) => t + 1);
  }, [splitView, optPanelOpen]);

  // Keep optimized drivers + selected
  useEffect(() => {
    if (!optimizedDrivers.length) {
      setSelectedDriverId(null);
      setOptPanelOpen(false);
      return;
    }
    if (selectedDriverId == null) {
      setSelectedDriverId(optimizedDrivers[0].driverId);
    } else {
      const stillExists = optimizedDrivers.some((d) => d.driverId === selectedDriverId);
      if (!stillExists) setSelectedDriverId(optimizedDrivers[0].driverId);
    }
  }, [optimizedDrivers, selectedDriverId]);

  const handleReverseSelected = async () => {
    if (selectedDriverId == null) return;
    await polyMgrRef.current?.reverseDriverRoute(selectedDriverId);
    // routesForExport auto-updates via onRoutesForExportChange
  };

  return (
    <div
      style={{
        width: "100%",
        height: "90vh",
        padding: "10px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          marginBottom: "10px",
          display: "flex",
          gap: "10px",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Toast ref={toastRef} />
        <Calendar
          value={fromDate}
          onChange={(e) => {
            const selectedDate = e.value as Date;
            setFromDate(selectedDate);
            if (toDate && selectedDate && toDate < selectedDate) setToDate(null);
          }}
          placeholder="From Date"
          dateFormat="dd/mm/yy"
          showIcon
        />
        <Calendar
          value={toDate}
          onChange={(e) => setToDate(e.value as Date)}
          placeholder="To Date"
          dateFormat="dd/mm/yy"
          showIcon
          minDate={fromDate || undefined}
        />

        <div className="dropdown-search font-bold text-white border-round">
          <MultiSelect
            id="RouteCode"
            name="RouteCode"
            options={routeCodeOptions}
            optionLabel="name"
            optionValue="routeCodeID"
            value={selectedRouteCodes}
            display="chip"
            onChange={handleRouteCodeChange}
            placeholder="Choose Route Code"
            style={{ width: "100%" }}
            filter
          />
        </div>

        <Button
          icon="pi pi-filter"
          onClick={handleFilter}
          disabled={!fromDate || !toDate}
          tooltip={"Filter"}
          tooltipOptions={{ position: "top" }}
        />
        <Button
          icon="pi pi-refresh"
          onClick={handleReset}
          tooltip={"Reset"}
          tooltipOptions={{ position: "top" }}
        />

        {/* Existing Split (Orders list) */}
        <Button
          icon={splitView ? <UnsplitIcon size={20} /> : <SplitIcon size={20} />}
          onClick={() => setSplitView((v) => !v)}
          aria-pressed={splitView}
          tooltip={splitView ? "Exit Split" : "Split View"}
          tooltipOptions={{ position: "top" }}
        />

        {/* NEW: Optimized View (enabled only when routes exist) */}
        <Button
          icon="pi pi-car"
          onClick={() => setOptPanelOpen((v) => !v)}
          disabled={routesForExport.length === 0}
          tooltip={
            routesForExport.length === 0
              ? "Run optimization first"
              : optPanelOpen
              ? "Hide Optimized View"
              : "Show Optimized View"
          }
          tooltipOptions={{ position: "top" }}
        />

        <Button onClick={() => window.open("/open-order?tab=geo", "_blank")} iconPos="left" severity="danger"  disabled={totalMissingGPS === 0} >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ marginRight: "6px" }}
          >
            <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z"></path>
            <circle cx="12" cy="9" r="2.5"></circle>
            <line x1="3" y1="3" x2="21" y2="21"></line>
          </svg>
          {` GPS: ${totalMissingGPS}`}
        </Button>

        <ExportRoutesExcel
          routes={routesForExport}
          label="Export to Excel"
          style={{ padding: "0.6rem 0.9rem" }}
        />

        <Button
          icon="pi pi-file-export"
          onClick={handleSaveToApi}
          disabled={!routesForExport.length || saving}
          loading={saving}
          tooltip={saving ? "Saving..." : "Save to delivery"}
          tooltipOptions={{ position: "top" }}
        />

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ display: "flex", gap: 10, marginLeft: "auto", flexWrap: "wrap" }}>
            {AGE_BUCKETS.map((b) => (
              <Tag
                key={b.key}
                value={
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, lineHeight: 1 }}>
                    <img src={pinSvgUrl(b.color)} alt="" style={{ height: 22, width: "auto", display: "block" }} />
                    <span>{`${b.label} (${(ageBucketCounts as any)[b.key]})`}</span>
                  </span>
                }
                style={{
                  background: "#f3f4f6",
                  //background: "#ffffff",
                  color: "#111827",
                  border: "1px solid #e5e7eb",
                  padding: "0.2rem 0.6rem",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          // gridTemplateColumns: splitView || optPanelOpen ? "minmax(0,1fr) 360px" : "1fr",
          gridTemplateColumns: splitView ||optPanelOpen ? "minmax(0,1fr) auto" : "1fr",
          gap: 10,
          flex: 1,
          minHeight: 0,
        }}
      >
        <div style={{ border: "1px solid #ddd", borderRadius: "6px", minWidth: 0 }}>
          <GoogleMapComponent
            lat={12.2958}
            lng={76.6394}
            orders={visibleOrders}
            totalOrderCount={mappedOrders.length}
            focusOrderId={focusedOrderId}
            onFocused={() => setFocusedOrderId(null)}
            resizeSignal={resizeTick}
            onRoutesForExportChange={setRoutesForExport}
            onOptimizedDriversChange={setOptimizedDrivers}
            polygonManagerRef={polyMgrRef}
          />
        </div>

        {/* Right panel: prefer Optimized View if open; else show Orders list if splitView */}
        {optPanelOpen ? (
          <OptimizedRoutesPanel
            drivers={optimizedDrivers}
            selectedDriverId={selectedDriverId}
            onChangeDriver={(id) => setSelectedDriverId(id)}
            onReverseSelected={handleReverseSelected}
            routesForExport={routesForExport}
          />
        ) : splitView ? (
          <OrderListPanel
            orders={mappedOrders}
            hiddenOrderIds={hiddenOrderIds}
            onToggle={toggleOrderVisibility}
            onShowAll={showAllOnMap}
            onFocusOrder={(id) => {
              setHiddenOrderIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
              });
              setFocusedOrderId(id);
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

export default OrderLocations;
