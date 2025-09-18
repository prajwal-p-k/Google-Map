


// import React from "react";

// export interface OrderLocation {
//   lat: number;
//   lng: number;
//   orderId: string;
//   customerName: string;
//   amount: number;
//   createdAt?: Date | string | null;
//   primaryContactNbr?: string | null;
//   taxableAmount?: number;
//   totalDistanceKm?: number;
// }

// export interface InfoPopupProps {
//   group: OrderLocation[];
//   selectedId: string;
//   onSelect: (id: string) => void;
// }

// /* ----- formatting helpers (local to popup) ----- */
// function formatINR(n?: number | null): string {
//   if (n == null || Number.isNaN(n)) return "—";
//   try {
//     return new Intl.NumberFormat("en-IN", {
//       style: "currency",
//       currency: "INR",
//       maximumFractionDigits: 2,
//     }).format(n);
//   } catch {
//     return `₹${(+n).toFixed(2)}`;
//   }
// }
// function orderAmount(o: OrderLocation): number | null {
//   const a = o.taxableAmount ?? o.amount;
//   return typeof a === "number" ? a : null;
// }

// export default function InfoPopup({ group, selectedId, onSelect }: InfoPopupProps) {
//   const selected =
//     group.find(g => String(g.orderId) === String(selectedId)) ?? group[0];

//   return (
//     <div
//       style={{
//         fontFamily:
//           "system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif",
//         minWidth: 300,
//         maxWidth: 380,
//       }}
//     >
//       <div style={{ margin: "0 0 8px 0", fontWeight: 600, color: "#111827" }}>
//         Orders at this location ({group.length})
//       </div>

//       {group.length > 1 && (
//         <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
//           {group.map(o => {
//             const active = String(o.orderId) === String(selectedId);
//             return (
//               <button
//                 key={o.orderId}
//                 onClick={() => onSelect(String(o.orderId))}
//                 style={{
//                   border: "1px solid #e5e7eb",
//                   padding: "4px 8px",
//                   borderRadius: 12,
//                   background: active ? "#111827" : "#fff",
//                   color: active ? "#fff" : "#111827",
//                   cursor: "pointer",
//                   fontSize: 12,
//                 }}
//                 title={`#${o.orderId}`}
//               >
//                 #{o.orderId}
//               </button>
//             );
//           })}
//         </div>
//       )}

//       <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
//         <b style={{ color: "#374151", marginRight: 6 }}>Order ID:</b>#{selected.orderId}
//       </p>
//       <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
//         <b style={{ color: "#374151", marginRight: 6 }}>Customer:</b>
//         {selected.customerName ?? "—"}
//       </p>
//       <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
//         <b style={{ color: "#374151", marginRight: 6 }}>Amount:</b>
//         {formatINR(orderAmount(selected))}
//       </p>
//     </div>
//   );
// }


import React from "react";

export interface OrderLocation {
  lat: number;
  lng: number;
  orderId: string;
  customerName: string;
  amount: number;
  createdAt?: Date | string | null;
  primaryContactNbr?: string | null;
  taxableAmount?: number;
  totalDistanceKm?: number;
}

export interface InfoPopupProps {
  group: OrderLocation[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/* ----- formatting helpers (local to popup) ----- */
function formatINR(n?: number | null): string {
  if (n == null || Number.isNaN(n)) return "—";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `₹${(+n).toFixed(2)}`;
  }
}
function orderAmount(o: OrderLocation): number | null {
  const a = o.taxableAmount ?? o.amount;
  return typeof a === "number" ? a : null;
}

export default function InfoPopup({ group, selectedId, onSelect }: InfoPopupProps) {
  const selected =
    group.find(g => String(g.orderId) === String(selectedId)) ?? group[0];

  return (
    <div
      style={{
        fontFamily:
          "system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif",
        minWidth: 300,
        maxWidth: 380,
      }}
    >
      <div style={{ margin: "0 0 8px 0", fontWeight: 600, color: "#111827" }}>
        Orders at this location ({group.length})
      </div>

      {group.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {group.map(o => {
            const active = String(o.orderId) === String(selectedId);
            return (
              <button
                key={o.orderId}
                onClick={() => onSelect(String(o.orderId))}
                style={{
                  border: "1px solid #e5e7eb",
                  padding: "4px 8px",
                  borderRadius: 12,
                  background: active ? "#111827" : "#fff",
                  color: active ? "#fff" : "#111827",
                  cursor: "pointer",
                  fontSize: 12,
                }}
                title={`#${o.orderId}`}
              >
                #{o.orderId}
              </button>
            );
          })}
        </div>
      )}

      <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
        <b style={{ color: "#374151", marginRight: 6 }}>Order ID:</b>#{selected.orderId}
      </p>
      <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
        <b style={{ color: "#374151", marginRight: 6 }}>Customer:</b>
        {selected.customerName ?? "—"}
      </p>
      <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
        <b style={{ color: "#374151", marginRight: 6 }}>Customer number:</b>
        {selected.primaryContactNbr ?? "—"}
      </p>
      <p style={{ margin: "6px 0", color: "#111827", fontSize: 14 }}>
        <b style={{ color: "#374151", marginRight: 6 }}>Amount:</b>
        {formatINR(orderAmount(selected))}
      </p>
      
    </div>
  );
}
