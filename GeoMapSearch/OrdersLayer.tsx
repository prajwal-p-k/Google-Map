

// src/components/GeoMap/OrdersLayer.tsx

// import React from "react";
// import { Marker, InfoWindow } from "@react-google-maps/api";
// import { Tag } from "primereact/tag";
// import { select } from "d3-selection";

// // ------------ Types ------------
// export type Order = {
//   orderID: number;
//   gpsLocation: string;
//   sequenceNo: number;
//   color?: string | null;

//   driverID?: number | null;
//   driverName?: string | null;
//   driverNumber?: string | null;

//   modifiedDate?: string | null;
//   taxableAmount?: number | null;

//   userName?: string | null;
//   userNumber?: string | null;

//   isInvoiced?: boolean | null;

//   delayedStatusId?: number | null;
//   delayedStatusName?: string | null;

//   // may exist from SP but we IGNORE for row-only totals
//   totalAssignedTodayAllDrivers?: number | null;
//   totalAssignedTodayForDriver?: number | null;
//   totalOrderDelivered?: number | null;
//   totalReturnOrCancelled?: number | null;
//   totalInvoicedForDriver?: number | null;
//   totalCancelledForDriver?: number | null;
//   isCancelled
// ?: number | boolean | null;
//    // 0 or 1
//    invoicedDate?: string | null;

// };

// type Props = {
//   markers: Order[];                                  // all rows you show on the map (today's payload)
//   groups: Record<string, Order[]>;                   // gps-key -> orders at that location
//   selectedLocKey: string | null;                     // current popup location key
//   setSelectedLocKey: (k: string | null) => void;
//   selectedOrderId: number | null;                    // which order is active in the popup
//   setSelectedOrderId: (id: number | null) => void;
//   mapRef: React.MutableRefObject<google.maps.Map | null>;
//   mapCenter: { lat: number; lng: number };
//   setMapCenter: (pos: { lat: number; lng: number }) => void;
//   highlightLocKey: string | null;
// };

// // ------------ Helpers ------------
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

// // Compute per-driver totals **from rows only**
// function computeDriverTotalsFromRows(
//   rows: Order[],
//   driverId?: number | null,
//   driverName?: string | null
// ) {
//   let forDriver = rows.filter(r => r.driverID != null && r.driverID === driverId);
//   if (forDriver.length === 0 && driverName) {
//     forDriver = rows.filter(r => (r.driverName ?? "") === driverName);
//   }

//   const assigned  = forDriver.length;
//   const delivered = forDriver.filter(r => r.isInvoiced === true).length;

//   // Treat totalReturnOrCancelled as a per-row flag: 1 means this row is cancelled/returned
//   const cancelled = forDriver.filter(r => (r.totalReturnOrCancelled ?? 0) > 0).length;

//   const pending   = Math.max(0, assigned - delivered - cancelled);
//   return { assigned, delivered, cancelled, pending };
// }

// // ------------ Colors ------------
// const COLORS = {
//   delayedRed: "#ff8800",
//   selectedYellow: "#109709ff",
//   invoicedRed: "#e53935",
//   defaultBlue: "#1976d2",
//   cancledcolor: "#F4DE20",
// };

// export default function OrdersLayer({
//   markers,
//   groups,
//   selectedLocKey,
//   setSelectedLocKey,
//   selectedOrderId,
//   setSelectedOrderId,
//   mapRef,
//   mapCenter,
//   setMapCenter,
//   highlightLocKey,
// }: Props) {
//   debugger;
//   console.log("OrdersLayer render: markers=", markers);
//   const keyToLatLng = (key: string | null): { lat: number; lng: number } | null => {
//     if (!key) return null;
//     const any = groups[key]?.[0];
//     return parseGpsLocation(any?.gpsLocation);
//   };

//   return (
//     <>
//       {/* Markers */}
//       {markers.map((m) => {
//         const pos = parseGpsLocation(m.gpsLocation);
//         const key = gpsKey(m.gpsLocation);
//         if (!pos || !key) return null;

//         const group = groups[key] ?? [];
//         const anyDelayed = group.some(x => !!x.delayedStatusId);
//         const anyInvoiced = group.some(x => !!x.isInvoiced);
//         const anyCancelled = group.some(x => x.isCancelled === true || x.isCancelled === 1);
//         const isSelectedLoc = selectedLocKey === key;
//         const isBouncing = highlightLocKey === key;
//         const isHot = isSelectedLoc || isBouncing;

//     const fillColor =
//     anyDelayed && anyInvoiced
//     ? COLORS.invoicedRed
//     : anyCancelled
//     ? COLORS.cancledcolor   
//     : anyDelayed
//     ? COLORS.delayedRed
//     : isHot
//     ? COLORS.selectedYellow
//     : anyInvoiced
//     ? COLORS.invoicedRed
//     : m.color || COLORS.defaultBlue;


//         return (
//           <Marker
//             key={key}
//             position={pos}
//             label={{ text: String(m.sequenceNo ?? ""), color: "#fff", fontSize: "12px" }}
//             icon={ getIcon(fillColor)}
//             animation={isBouncing ? google.maps.Animation.BOUNCE : undefined}
//             zIndex={isHot ? 999999 : undefined}
//             onClick={() => {
//               setSelectedLocKey(key);
//               const top = group.reduce(
//                 (acc, cur) => ((acc?.sequenceNo ?? -1) > (cur.sequenceNo ?? -1) ? acc : cur),
//                 group[0]
//               );
//               setSelectedOrderId(top?.orderID ?? null);
//               setMapCenter(pos);
//               mapRef.current?.panTo(pos);
//             }}
//           />
//         );
//       })}

//       {selectedLocKey && (
//         <InfoWindow
//           position={keyToLatLng(selectedLocKey) ?? mapCenter}
//           onCloseClick={() => {
//             setSelectedLocKey(null);
//             setSelectedOrderId(null);
//           }}
//           options={{ pixelOffset: new google.maps.Size(0, -40) }}
//         >
//           {(() => {
//             //const ordersHere = groups[selectedLocKey] ?? [];

//             const ordersHereRaw = groups[selectedLocKey] ?? [];

//             const ordersHere = Array.from(
//               new Map(ordersHereRaw.map(o => [o.orderID, o])).values()
//             );

//             const many = ordersHere.length > 1;

//             const selectedOrder =
//               ordersHere.find(x => x.orderID === selectedOrderId) ||
//               ordersHere.reduce(
//                 (acc, cur) => ((acc?.sequenceNo ?? -1) > (cur.sequenceNo ?? -1) ? acc : cur),
//                 ordersHere[0]
//               );

//             // ---- Driver totals (React-only; from rows) ----
//            let driverName = "—";
//             let assigned = 0, delivered = 0, cancelled = 0, pending = 0;

//             if (selectedOrder) {
//               driverName = selectedOrder.driverName ?? "—";
//               assigned  = selectedOrder.totalAssignedTodayForDriver ?? 0;
//               delivered = selectedOrder.totalInvoicedForDriver ?? 0;
//               cancelled = selectedOrder.totalCancelledForDriver ?? 0;
//               pending = Math.max(0, assigned - delivered - cancelled);
//             }

//             return (
//               <div style={{ minWidth: 280, fontSize: 14, lineHeight: 1.35 }}>
//                 {/* Tag row */}
//                 <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
//                   <Tag value={`Driver: ${driverName}`} style={{ background: "#0ea5e9", color: "white" }} rounded />
//                   <Tag value={`Assigned: ${assigned}`}  style={{ background: "#e5e7eb", color: "#111827" }} />
//                   <Tag value={`Delivered: ${delivered}`} style={{ background: "#86efac", color: "#14532d" }} />
//                   <Tag value={`Cancelled: ${cancelled}`} style={{ background: "#fde68a", color: "#78350f" }} />
//                   <Tag value={`Pending: ${pending}`}   style={{ background: "#fecaca", color: "#7f1d1d" }} />
//                 </div>

//                 <div style={{ marginBottom: many ? 8 : 0, fontWeight: 600 }}>
//                   Orders at this location ({ordersHere.length})
//                 </div>

//                 {many && (
//                   <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
//                     {ordersHere.map(o => {
//                       const isActive = o.orderID === selectedOrder?.orderID;
//                       return (
//                         <button
//                           key={o.orderID}
//                           onClick={() => setSelectedOrderId(o.orderID)}
//                           style={{
//                             border: "1px solid #e5e7eb",
//                             padding: "4px 8px",
//                             borderRadius: 12,
//                             background: isActive ? "#111827" : "#fff",
//                             color: isActive ? "#fff" : "#111827",
//                             cursor: "pointer",
//                             fontSize: 12,
//                           }}
//                           title={`Seq ${o.sequenceNo}`}
//                         >
//                           #{o.orderID}
//                         </button>
//                       );
//                     })}
//                   </div>
//                 )}

//                 {selectedOrder ? (
//                   <div>
//                     <p style={{ margin: "6px 0" }}>
//                       <b>Order ID:</b> {selectedOrder.orderID}{" "}
//                       <span style={{ opacity: 0.7 }}>(Seq {selectedOrder.sequenceNo})</span>
//                     </p>
//                     <p style={{ margin: "6px 0" }}>
//                       <b>Driver:</b> {selectedOrder.driverName ?? "—"}
//                     </p>
//                     <p style={{ margin: "6px 0" }}>
//                       <b>Driver Phone no:</b> {selectedOrder.driverNumber ?? "—"}
//                     </p>

//                     {/* Show delayed only if delayed and NOT invoiced */}
//                     {selectedOrder.delayedStatusId && !selectedOrder.isInvoiced ? (
//                       <p style={{ margin: "6px 0" }}>
//                         <b>Status:</b>{" "}
//                         <span style={{ color: "#d32f2f", fontWeight: 600 }}>
//                           {selectedOrder.delayedStatusName ?? "Delayed"}
//                         </span>
//                       </p>
//                     ) : null}

//                     {selectedOrder.isInvoiced && (
//                       <p style={{ margin: "6px 0" }}>
//                         <b>Delivery Date:</b>{" "}
//                         {selectedOrder.invoicedDate
//                           ? new Date(selectedOrder.invoicedDate).toLocaleString()
//                           : "N/A"}
//                       </p>
//                     )}

//                     <p style={{ margin: "6px 0" }}>
//                       <b>Amount:</b> ₹{(selectedOrder.taxableAmount ?? 0).toFixed(2)}
//                     </p>
//                     <p style={{ margin: "6px 0" }}>
//                       <b>Customer:</b> {selectedOrder.userName ?? "—"}
//                     </p>
//                     <p style={{ margin: "6px 0" }}>
//                       <b>Customer Phone no:</b> {selectedOrder.userNumber ?? "—"}
//                     </p>
//                   </div>
//                 ) : (
//                   <div>No order data.</div>
//                 )}
//               </div>
//             );
//           })()}
//         </InfoWindow>
//       )}
//     </>
//   );
// }



import React from "react";
import { Marker, InfoWindow } from "@react-google-maps/api";
import { Tag } from "primereact/tag";

/* ======================
   Types
   ====================== */
export type Order = {
  orderID: number;
  gpsLocation: string;
  sequenceNo: number;
  color?: string | null;

  driverID?: number | null;
  driverName?: string | null;
  driverNumber?: string | null;

  modifiedDate?: string | null;
  taxableAmount?: number | null;

  userName?: string | null;
  userNumber?: string | null;

  isInvoiced?: boolean | null;

  delayedStatusId?: number | null;
  delayedStatusName?: string | null;

  // may exist from SP but we IGNORE for row-only totals
  totalAssignedTodayAllDrivers?: number | null;
  totalAssignedTodayForDriver?: number | null;
  totalOrderDelivered?: number | null;
  totalReturnOrCancelled?: number | null;
  totalInvoicedForDriver?: number | null;
  totalCancelledForDriver?: number | null;

  isCancelled?: number | boolean | null; // 0/1 or boolean
  invoicedDate?: string | null;
  deliverySeqForDriver?: number | null;
};

type Props = {
  markers: Order[];
  groups: Record<string, Order[]>;
  selectedLocKey: string | null;
  setSelectedLocKey: (k: string | null) => void;
  selectedOrderId: number | null;
  setSelectedOrderId: (id: number | null) => void;
  mapRef: React.MutableRefObject<google.maps.Map | null>;
  mapCenter: { lat: number; lng: number };
  setMapCenter: (pos: { lat: number; lng: number }) => void;
  highlightLocKey: string | null;
};

/* ======================
   Helpers
   ====================== */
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

function pinSvgUrl(color: string): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
      <path d="M12 2c-4.418 0-8 3.582-8 8 0 5.25 8 12 8 12s8-6.75 8-12c0-4.418-3.582-8-8-8z"
            fill="${color}" stroke="white" stroke-width="1.5"/>
    </svg>
  `;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function getIcon(color: string = "#1976d2"): google.maps.Icon {
  return {
    url: pinSvgUrl(color),
    scaledSize: new google.maps.Size(36, 36),
    anchor: new google.maps.Point(18, 36),
  };
}


function getDisplaySeq(order: Order): number | null {
  if (order.isInvoiced && order.deliverySeqForDriver && order.deliverySeqForDriver > 0) {
    return order.deliverySeqForDriver;
  }
  return order.sequenceNo ?? null;
}

function displaySeqOrInf(o?: Order | null): number {
  const s = o ? getDisplaySeq(o) : null;
  return typeof s === "number" && Number.isFinite(s) ? s : Number.POSITIVE_INFINITY;
}

function chooseDeliveredOrder(list: Order[]): Order | null {
  const delivered = list.filter(o => !!o.isInvoiced);
  if (!delivered.length) return null;

  let best = delivered[0];
  for (const o of delivered) {
    const a = displaySeqOrInf(o);
    const b = displaySeqOrInf(best);
    if (a < b) best = o;
  }
  return best;
}

function getGroupLabelSeq(group: Order[]): number | null {
  const deliveredChoice = chooseDeliveredOrder(group);
  if (deliveredChoice) return getDisplaySeq(deliveredChoice);

  const fallback = chooseDefaultOrder(group);
  return fallback ? getDisplaySeq(fallback) : null;
}


function chooseDefaultOrder(list: Order[]): Order | null {
  if (!list.length) return null;
  const delayedOpen = list.filter(o => !!o.delayedStatusId && !o.isInvoiced);
  const pool = delayedOpen.length ? delayedOpen : list;

  let best = pool[0];
  for (const o of pool) {
    if (displaySeqOrInf(o) < displaySeqOrInf(best)) best = o;
  }
  return best ?? list[0] ?? null;
}

function deriveDriverTotalsFromSelected(selected?: Order | null) {
  const assigned = selected?.totalAssignedTodayForDriver ?? 0;
  const delivered = selected?.totalInvoicedForDriver ?? 0;
  const cancelled = selected?.totalCancelledForDriver ?? 0;
  const pending = Math.max(0, assigned - delivered - cancelled);
  return { assigned, delivered, cancelled, pending };
}

const COLORS = {
  delayedRed: "#ff8800",
  selectedYellow: "#109709ff",
  invoicedRed: "#e53935",
  defaultBlue: "#1976d2",
  cancledcolor: "#F4DE20",
};

export default function OrdersLayer({
  markers,
  groups,
  selectedLocKey,
  setSelectedLocKey,
  selectedOrderId,
  setSelectedOrderId,
  mapRef,
  mapCenter,
  setMapCenter,
  highlightLocKey,
}: Props) {
  const keyToLatLng = (key: string | null): { lat: number; lng: number } | null => {
    if (!key) return null;
    const any = groups[key]?.[0];
    return parseGpsLocation(any?.gpsLocation);
  };

  return (
    <>
      {/* ------- Markers ------- */}
      {markers.map((m) => {
        const pos = parseGpsLocation(m.gpsLocation);
        const key = gpsKey(m.gpsLocation);
        if (!pos || !key) return null;

        const group = groups[key] ?? [];

        const anyDelayed = group.some(x => !!x.delayedStatusId);
        const anyInvoiced = group.some(x => !!x.isInvoiced);
        const anyCancelled = group.some(x => x.isCancelled === true || x.isCancelled === 1);

        const isSelectedLoc = selectedLocKey === key;
        const isBouncing = highlightLocKey === key;
        const isHot = isSelectedLoc || isBouncing;

        const fillColor =
          anyDelayed && anyInvoiced
            ? COLORS.invoicedRed
            : anyCancelled
            ? COLORS.cancledcolor
            : anyDelayed
            ? COLORS.delayedRed
            : isHot
            ? COLORS.selectedYellow
            : anyInvoiced
            ? COLORS.invoicedRed
            : m.color || COLORS.defaultBlue;

        return (
          <Marker
            key={key}
            position={pos}
            label={(() => {
  const seq = getGroupLabelSeq(group);
  return typeof seq === "number"
    ? { text: String(seq), color: "#fff", fontSize: "12px" }
    : undefined; // hide if nothing sensible
})()}

            icon={getIcon(fillColor)}
            animation={isBouncing ? google.maps.Animation.BOUNCE : undefined}
            zIndex={isHot ? 999999 : undefined}
            onClick={() => {
              setSelectedLocKey(key);
              const def = chooseDefaultOrder(group);
              setSelectedOrderId(def?.orderID ?? null);
              setMapCenter(pos);
              mapRef.current?.panTo(pos);
            }}
          />
        );
      })}

      {/* ------- Info Window ------- */}
      {selectedLocKey && (
        <InfoWindow
          position={keyToLatLng(selectedLocKey) ?? mapCenter}
          onCloseClick={() => {
            setSelectedLocKey(null);
            setSelectedOrderId(null);
          }}
          options={{ pixelOffset: new google.maps.Size(0, -40) }}
        >
          {(() => {
            // Deduplicate any accidental duplicate orders by ID
            const ordersHereRaw = groups[selectedLocKey] ?? [];
            const ordersHere = Array.from(new Map(ordersHereRaw.map(o => [o.orderID, o])).values());

            const many = ordersHere.length > 1;

            const selectedOrder =
              ordersHere.find(x => x.orderID === selectedOrderId) ??
              chooseDefaultOrder(ordersHere);

            // Per-driver totals from the selected row’s aggregates
            const { assigned, delivered, cancelled, pending } =
              deriveDriverTotalsFromSelected(selectedOrder);

            const driverName = selectedOrder?.driverName ?? "—";

            return (
              <div style={{ minWidth: 280, fontSize: 14, lineHeight: 1.35 }}>
                {/* Tag row */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                   <Tag value={`Driver: ${driverName}`} style={{ background: "#0ea5e9", color: "white" }} rounded />
                   <Tag value={`Assigned: ${assigned}`}  style={{ background: "#e5e7eb", color: "#111827" }} />
                   <Tag value={`Delivered: ${delivered}`} style={{ background: "#86efac", color: "#14532d" }} />
                   <Tag value={`Cancelled: ${cancelled}`} style={{ background: "#fde68a", color: "#78350f" }} />
                   <Tag value={`Pending: ${pending}`}   style={{ background: "#fecaca", color: "#7f1d1d" }} /> 
                </div>

                <div style={{ marginBottom: many ? 8 : 0, fontWeight: 600 }}>
                  Orders at this location ({ordersHere.length})
                </div>

                {many && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                    {ordersHere.map(o => {
                      const isActive = o.orderID === selectedOrder?.orderID;
                      return (
                        <button
                          key={o.orderID}
                          onClick={() => setSelectedOrderId(o.orderID)}
                          style={{
                            border: "1px solid #e5e7eb",
                            padding: "4px 8px",
                            borderRadius: 12,
                            background: isActive ? "#111827" : "#fff",
                            color: isActive ? "#fff" : "#111827",
                            cursor: "pointer",
                            fontSize: 12,
                          }}
                          title={`Seq ${getDisplaySeq(o) ?? "-"}`}
                        >
                          #{o.orderID}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedOrder ? (
                  <div>
                    <p style={{ margin: "6px 0" }}>
                      <b>Order ID:</b> {selectedOrder.orderID}{" "}
                      <span style={{ opacity: 0.7 }}>
                        (Seq {getDisplaySeq(selectedOrder) ?? "-"})
                      </span>
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      <b>Driver:</b> {selectedOrder.driverName ?? "—"}
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      <b>Driver Phone no:</b> {selectedOrder.driverNumber ?? "—"}
                    </p>

                    {/* Show delayed only if delayed and NOT invoiced */}
                    {/* {selectedOrder.delayedStatusId && !selectedOrder.isInvoiced ? (
                      <p style={{ margin: "6px 0" }}>
                        <b>Status:</b>{" "}
                        <span style={{ color: "#d32f2f", fontWeight: 600 }}>
                          {selectedOrder.delayedStatusName ?? "Delayed"}
                        </span>
                      </p>
                    ) : null} */}

                    {selectedOrder.isCancelled === 1 ? (
  <p style={{ margin: "6px 0" }}>
    <b>Status:</b>{" "}
    <span style={{ color: "#d32f2f", fontWeight: 600 }}>
      Order is cancelled
    </span>
  </p>
) : selectedOrder.delayedStatusId && !selectedOrder.isInvoiced ? (
  <p style={{ margin: "6px 0" }}>
    <b>Status:</b>{" "}
    <span style={{ color: "#d32f2f", fontWeight: 600 }}>
      {selectedOrder.delayedStatusName ?? "Delayed"}
    </span>
  </p>
) : null}

                    {/* Delivery timestamp for invoiced */}
                    {selectedOrder.isInvoiced && (
                      <p style={{ margin: "6px 0" }}>
                        <b>Delivery Date:</b>{" "}
                        {selectedOrder.invoicedDate
                          ? new Date(selectedOrder.invoicedDate).toLocaleString()
                          : "N/A"}
                      </p>
                    )}

                    <p style={{ margin: "6px 0" }}>
                      <b>Amount:</b> ₹{(selectedOrder.taxableAmount ?? 0).toFixed(2)}
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      <b>Customer:</b> {selectedOrder.userName ?? "—"}
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      <b>Customer Phone no:</b> {selectedOrder.userNumber ?? "—"}
                    </p>
                  </div>
                ) : (
                  <div>No order data.</div>
                )}
              </div>
            );
          })()}
        </InfoWindow>
      )}
    </>
  );
}
