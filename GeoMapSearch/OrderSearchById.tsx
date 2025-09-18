
// import React, { useEffect, useMemo, useRef, useState } from "react";
// import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from "@react-google-maps/api";
// import orderServices from "../../services/orders/orderservice";

// type Order = {
//   orderID: number;
//   gpsLocation: string;
//   sequenceNo: number;
//   color?: string | null;
//   driverName?: string | null;
//   modifiedDate?: string | null;
//   taxableAmount?: number | null;
//   userName?: string | null;
//   userNumber?: string | null;
//   isInvoiced?: boolean | null;
//   delayedStatusId?: number | null;
//   delayedStatusName?: string | null;
// driverNumber?: string | null;
// };

// function parseGpsLocation(gps?: string | null): { lat: number; lng: number } | null {
//   if (!gps || !gps.includes(",")) return null;
//   const [a, b] = gps.split(",");
//   const lat = parseFloat(a.trim());
//   const lng = parseFloat(b.trim());
//   return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
// }

// function gpsKey(gps?: string | null): string | null {
//   if (!gps) return null;
//   return gps.replace(/\s+/g, "").trim();
// }

// function deduplicateByLocation(list: Order[]): Order[] {
//   const byLoc = new Map<string, Order>();
//   for (const o of list) {
//     const key = gpsKey(o.gpsLocation);
//     if (!key) continue;
//     const prev = byLoc.get(key);
//     if (!prev || (o.sequenceNo ?? 0) > (prev.sequenceNo ?? 0)) {
//       byLoc.set(key, o);
//     }
//   }
//   return Array.from(byLoc.values());
// }

// function groupByLocation(list: Order[]): Record<string, Order[]> {
//   const g: Record<string, Order[]> = {};
//   for (const o of list) {
//     const key = gpsKey(o.gpsLocation);
//     if (!key) continue;
//     (g[key] ??= []).push(o);
//   }
//   // Sort by sequence so it’s easy to read (lowest→highest)
//   Object.values(g).forEach(arr => arr.sort((a, b) => (a.sequenceNo ?? 0) - (b.sequenceNo ?? 0)));
//   return g;
// }

// function pinSvgUrl(color: string): string {
//   const svg = `
//     <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
//       <path d="M12 2c-4.418 0-8 3.582-8 8 0 5.25 8 12 8 12s8-6.75 8-12c0-4.418-3.582-8-8-8z"
//             fill="${color}" stroke="white" stroke-width="1.5"/>
//     </svg>
//   `;
//   return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
// }

// function getIcon(color: string = "#1976d2"): google.maps.Icon {
//   return {
//     url: pinSvgUrl(color),
//     scaledSize: new google.maps.Size(36, 36),
//     anchor: new google.maps.Point(18, 36),
//   };
// }

// const COLORS = {
//   delayedRed: "#a24828ff",
//   selectedYellow: "#fff200",
//   invoicedRed: "#e53935",
//   defaultBlue: "#1976d2",
// };

// export default function OrdersMap() {

//   const [rawOrders, setRawOrders] = useState<Order[]>([]);

//   const [selectedLocKey, setSelectedLocKey] = useState<string | null>(null);
//   const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

//   const [mapCenter, setMapCenter] = useState({ lat: 12.3051, lng: 76.6552 });
//   const [searchId, setSearchId] = useState<number | "">("");

//   const [highlightLocKey, setHighlightLocKey] = useState<string | null>(null);

//   const mapRef = useRef<google.maps.Map | null>(null);

//   const { isLoaded } = useJsApiLoader({
//     googleMapsApiKey: "AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k",
//   });

//   useEffect(() => {
//     (async () => {
//       try {
//         const data: any = await orderServices.getDriverOrdersDailySummary();
//         console.log("Fetched orders:", data);
//         const list: any[] = Array.isArray(data?.orders) ? data.orders : Array.isArray(data) ? data : [];
//         setRawOrders(list as Order[]);
//       } catch (err) {
//         console.error("Failed to fetch orders", err);
//       }
//     })();
//   }, []);

//   const groups = useMemo(() => groupByLocation(rawOrders), [rawOrders]);
//   const markers = useMemo(() => deduplicateByLocation(rawOrders), [rawOrders]);

//   const keyToLatLng = (key: string | null): { lat: number; lng: number } | null => {
//     if (!key) return null;
//     const any = groups[key]?.[0];
//     return parseGpsLocation(any?.gpsLocation);
//   };

//   const handleSearch = () => {
//     if (!searchId) return;
//     const order = rawOrders.find(o => o.orderID === Number(searchId));
//     if (!order) return alert("Order not found!");
//     const key = gpsKey(order.gpsLocation);
//     const pos = parseGpsLocation(order.gpsLocation);
//     if (!key || !pos) return alert("Invalid GPS location!");

//     setSelectedLocKey(key);
//     setSelectedOrderId(order.orderID);

//     setMapCenter(pos);
//     mapRef.current?.panTo(pos);
//     mapRef.current?.setZoom(16);

//     setHighlightLocKey(key);
//     window.setTimeout(() => setHighlightLocKey(null), 3000);
//   };

//   if (!isLoaded) return <div>Loading map…</div>;

//   return (
//     <div>
//       <div style={{ marginBottom: 12 }}>
//         <input
//           type="number"
//           placeholder="Search Order ID"
//           value={searchId}
//           onChange={(e) => setSearchId(e.target.value ? Number(e.target.value) : "")}
//           style={{ padding: "6px 10px", width: 200, marginRight: 8 }}
//         />
//         <button onClick={handleSearch} style={{ padding: "6px 12px", cursor: "pointer" }}>
//           Search
//         </button>
//       </div>

//       <GoogleMap
//         center={mapCenter}
//         zoom={12}
//         onLoad={(m) => { mapRef.current = m; }}
//         mapContainerStyle={{ width: "100%", height: "600px" }}
//       >
//         {markers.map((m) => {
//           const pos = parseGpsLocation(m.gpsLocation);
//           const key = gpsKey(m.gpsLocation);
//           if (!pos || !key) return null;

//           const group = groups[key] ?? [];
//           const anyDelayed = group.some(x => !!x.delayedStatusId);
//           const anyInvoiced = group.some(x => !!x.isInvoiced);

//           const isSelectedLoc = selectedLocKey === key;
//           const isBouncing = highlightLocKey === key;
//           const isHot = isSelectedLoc || isBouncing;

//           // Marker color priority at LOCATION level:
//           // any delayed -> red; else selected -> yellow; else any invoiced -> red; else custom/default
//           const fillColor = anyDelayed
//             ? COLORS.delayedRed
//             : isHot
//             ? COLORS.selectedYellow
//             : anyInvoiced
//             ? COLORS.invoicedRed
//             : m.color || COLORS.defaultBlue;

//           return (
//             <Marker
//               key={key}
//               position={pos}
//               label={{ text: String(m.sequenceNo), color: "#fff", fontSize: "12px" }}
//               icon={getIcon(fillColor)}
//               animation={isBouncing ? google.maps.Animation.BOUNCE : undefined}
//               zIndex={isHot ? 999999 : undefined}
//               onClick={() => {
//                 setSelectedLocKey(key);
//                 // Default select = the order with the highest sequence at this location
//                 const top = group.reduce((acc, cur) =>
//                   (acc?.sequenceNo ?? -1) > (cur.sequenceNo ?? -1) ? acc : cur, group[0]
//                 );
//                 setSelectedOrderId(top?.orderID ?? null);
//                 setMapCenter(pos);
//               }}
//             />
//           );
//         })}

// {selectedLocKey && (
//   <InfoWindow
//     position={keyToLatLng(selectedLocKey) ?? mapCenter}
//     onCloseClick={() => { setSelectedLocKey(null); setSelectedOrderId(null); }}
//     options={{ pixelOffset: new google.maps.Size(0, -40) }}
//   >
//     {(() => {
//       const ordersHere = groups[selectedLocKey] ?? [];
//       const many = ordersHere.length > 1;

//       const selectedOrder =
//         ordersHere.find(x => x.orderID === selectedOrderId) ||
//         ordersHere.reduce(
//           (acc, cur) => ((acc?.sequenceNo ?? -1) > (cur.sequenceNo ?? -1) ? acc : cur),
//           ordersHere[0]
//         );

//       return (
//         <div style={{ minWidth: 260, fontSize: 14, lineHeight: 1.35 }}>
//           <div style={{ marginBottom: many ? 8 : 0, fontWeight: 600 }}>
//             Orders at this location ({ordersHere.length})
//           </div>

//           {/* Only render the chips when there are multiple orders */}
//           {many && (
//             <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
//               {ordersHere.map(o => {
//                 const isActive = o.orderID === selectedOrder?.orderID;
//                 return (
//                   <button
//                     key={o.orderID}
//                     onClick={() => setSelectedOrderId(o.orderID)}
//                     style={{
//                       border: "1px solid #e5e7eb",
//                       padding: "4px 8px",
//                       borderRadius: 12,
//                       background: isActive ? "#111827" : "#fff",
//                       color: isActive ? "#fff" : "#111827",
//                       cursor: "pointer",
//                       fontSize: 12,
//                     }}
//                     title={`Seq ${o.sequenceNo}`}
//                   >
//                     #{o.orderID}
//                   </button>
//                 );
//               })}
//             </div>
//           )}

//           {/* Details */}
//           {selectedOrder ? (
//             <div>
//               <p style={{ margin: "6px 0" }}>
//                 <b>Order ID:</b> {selectedOrder.orderID}{" "}
//                 <span style={{ opacity: 0.7 }}>(Seq {selectedOrder.sequenceNo})</span>
//               </p>
//               <p style={{ margin: "6px 0" }}>
//                 <b>Driver:</b> {selectedOrder.driverName ?? "—"}
//               </p>
//               <p style={{ margin: "6px 0" }}>
//                 <b>Driver Phone no:</b> {selectedOrder.driverNumber ?? "—"}
//               </p>

//               {selectedOrder.delayedStatusId ? (
//                 <p style={{ margin: "6px 0" }}>
//                   <b>Status:</b>{" "}
//                   <span style={{ color: "#d32f2f", fontWeight: 600 }}>
//                     {selectedOrder.delayedStatusName ?? "Delayed"}
//                   </span>
//                 </p>
//               ) : null}

//               {selectedOrder.isInvoiced && (
//                 <p style={{ margin: "6px 0" }}>
//                   <b>Delivery Date:</b>{" "}
//                   {selectedOrder.modifiedDate
//                     ? new Date(selectedOrder.modifiedDate).toLocaleString()
//                     : "N/A"}
//                 </p>
//               )}
//               <p style={{ margin: "6px 0" }}>
//                 <b>Amount:</b> ₹{selectedOrder.taxableAmount?.toFixed(2) ?? "0.00"}
//               </p>
//               <p style={{ margin: "6px 0" }}>
//                 <b>Customer:</b> {selectedOrder.userName ?? "—"}
//               </p>
//               <p style={{ margin: "6px 0" }}>
//                 <b>Customer Phone no:</b> {selectedOrder.userNumber ?? "—"}
//               </p>
//             </div>
//           ) : (
//             <div>No order data.</div>
//           )}
//         </div>
//       );
//     })()}
//   </InfoWindow>
// )}


//       </GoogleMap>
//     </div>
//   );
// }



import React, { useEffect, useMemo, useRef, useState } from "react";
import { GoogleMap, useJsApiLoader } from "@react-google-maps/api";
import orderServices from "../../services/orders/orderservice";
import OrdersLayer from "./OrdersLayer";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";

export type Order = {
  orderID: number;
  gpsLocation: string;
  sequenceNo: number;
  color?: string | null;
  driverName?: string | null;
  modifiedDate?: string | null;
  taxableAmount?: number | null;
  userName?: string | null;
  userNumber?: string | null;
  isInvoiced?: boolean | null;
  delayedStatusId?: number | null;
  delayedStatusName?: string | null;
  driverNumber?: string | null;
  totalOrderDelivered?: number;
  totalReturnOrCancelled?: number;
};

function parseGpsLocation(gps?: string | null): { lat: number; lng: number } | null {
  if (!gps || !gps.includes(",")) return null;
  const [a, b] = gps.split(",");
  const lat = parseFloat(a.trim());
  const lng = parseFloat(b.trim());
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}
function gpsKey(gps?: string | null): string | null {
  if (!gps) return null;
  return gps.replace(/\s+/g, "").trim();
}
function deduplicateByLocation(list: Order[]): Order[] {
  const byLoc = new Map<string, Order>();
  for (const o of list) {
    const key = gpsKey(o.gpsLocation);
    if (!key) continue;
    const prev = byLoc.get(key);
    if (!prev || (o.sequenceNo ?? 0) > (prev.sequenceNo ?? 0)) {
      byLoc.set(key, o);
    }
  }
  return Array.from(byLoc.values());
}
function groupByLocation(list: Order[]): Record<string, Order[]> {
  const g: Record<string, Order[]> = {};
  for (const o of list) {
    const key = gpsKey(o.gpsLocation);
    if (!key) continue;
    (g[key] ??= []).push(o);
  }
  Object.values(g).forEach(arr => arr.sort((a, b) => (a.sequenceNo ?? 0) - (b.sequenceNo ?? 0)));
  return g;
}

export default function OrdersMap() {
  const [rawOrders, setRawOrders] = useState<Order[]>([]);
  const [totals, setTotals] = useState({
    totalOrders: 0,
    totalDelivered: 0,
    totalCancelled: 0,
    totalPending: 0,
    totaldelayed: 0,
  });
  const [selectedLocKey, setSelectedLocKey] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const [mapCenter, setMapCenter] = useState({ lat: 12.3051, lng: 76.6552 });
  const [searchId, setSearchId] = useState<number | "">("");

  const [highlightLocKey, setHighlightLocKey] = useState<string | null>(null);

  const mapRef = useRef<google.maps.Map | null>(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: "AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k",
  });

  useEffect(() => {
    (async () => {
      try {
        const data: any = await orderServices.getDriverOrdersDailySummary();
        // console.log("Fetched orders:", data);
        const list: any[] = Array.isArray(data?.orders)
          ? data.orders
          : Array.isArray(data)
          ? data
          : [];
        setRawOrders(list as Order[]);
      } catch (err) {
        console.error("Failed to fetch orders", err);
      }
    })();
  }, []);

useEffect(() => {
  (async () => {
    try {
      const data: any = await orderServices.getDriverOrdersDailySummary();
      const list: any[] = Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data)
        ? data
        : [];
      setRawOrders(list as Order[]);

      const totalOrders = list.length;

      const totalDelivered = list.filter(o => o.isInvoiced).length;

      const totalCancelled = list.reduce(
        (acc, o) => acc + (o.totalReturnOrCancelled ?? 0),
        0
      );

      const totaldelayed = list.filter(
        o => !o.isInvoiced && o.delayedStatusId != null
      ).length;
      const totalPending = totalOrders - totalDelivered - totalCancelled- totaldelayed;

      setTotals({ totalOrders, totalDelivered, totalCancelled,totalPending, totaldelayed });
    } catch (err) {
      console.error("Failed to fetch orders", err);
    }
  })();
}, []);

  const groups = useMemo(() => groupByLocation(rawOrders), [rawOrders]);
  const markers = useMemo(() => deduplicateByLocation(rawOrders), [rawOrders]);

  const handleSearch = () => {
    if (!searchId) return;
    const order = rawOrders.find(o => o.orderID === Number(searchId));
    if (!order) return alert("Order not found!");

    const key = gpsKey(order.gpsLocation);
    const pos = parseGpsLocation(order.gpsLocation);
    if (!key || !pos) return alert("Invalid GPS location!");

    setSelectedLocKey(key);
    setSelectedOrderId(order.orderID);

    setMapCenter(pos);
    mapRef.current?.panTo(pos);
    mapRef.current?.setZoom(16);

    setHighlightLocKey(key);
    window.setTimeout(() => setHighlightLocKey(null), 3000);
  };

  if (!isLoaded) return <div>Loading map…</div>;

  return (
    <div>
     
      <div style={{ margin: 12, display: "flex", alignItems: "center", gap: "8px" ,}}>
       
       <InputText
      type="number"
       value={searchId !== "" ? searchId.toString() : ""}
       onChange={(e) => setSearchId(e.target.value ? Number(e.target.value) : "")}
       placeholder="Search Order ID"
         />
         <Button
        icon="pi pi-filter"
        onClick={handleSearch}
        tooltip={"Filter"}
        tooltipOptions={{ position: "top" }}
        />

         <div style={{ margin: "12px", display: "flex", gap: "12px" }}>
        <Tag value={`📦 Total Orders: ${totals.totalOrders}`} severity="info" />
        <Tag value={`✅ Delivered: ${totals.totalDelivered}`} severity="success" />
        <Tag value={`❌ Cancelled: ${totals.totalCancelled}`} severity="danger" />
        <Tag value={`🚚 Pending: ${totals.totalPending}`} severity="warning" />
        <Tag value={`⏰ Delayed: ${totals.totaldelayed}`} severity="danger" />
      </div>
      </div>

      <div style={{ margin: 12,border: '1px solid #ccc', borderRadius: '8px', overflow: 'hidden' }}>
  <GoogleMap
    center={mapCenter}
    zoom={12}
    onLoad={(m) => {
      mapRef.current = m;
    }}
    mapContainerStyle={{ width: "100%", height: "580px" }}
  >

    <OrdersLayer
      markers={markers}
      groups={groups}
      selectedLocKey={selectedLocKey}
      setSelectedLocKey={setSelectedLocKey}
      selectedOrderId={selectedOrderId}
      setSelectedOrderId={setSelectedOrderId}
      mapRef={mapRef}
      mapCenter={mapCenter}
      setMapCenter={setMapCenter}
      highlightLocKey={highlightLocKey}
    />
  </GoogleMap>
</div>
    </div>
  );
}
