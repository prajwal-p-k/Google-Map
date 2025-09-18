// import React, { useEffect, useRef, useState } from "react";
// import PolygonManager from "./PolygonManager";
// export interface OrderLocation {
//   lat: number;
//   lng: number;
//   orderId: string;
//   customerName: string;
//   amount: number;
//   createdAt?: Date | string | null;
//   primaryContactNbr?: string | null;
//   taxableAmount?: number;
// }

// export interface GoogleMapProps {
//   lat: number;
//   lng: number;
//   orders: OrderLocation[];
//   /** When set, this order's marker does a brief hop animation */
//   focusOrderId?: string | null;
//   onFocused?: () => void;
// }

// /* ===== Icon helpers (no google.* at module top-level) ===== */
// const DEFAULT_COLOR = "#2e7d32";

// function pinSvgUrl(color: string): string {
//   const svg = `
//     <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//       <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
//             fill="${color}" stroke="white" stroke-width="1.5"/>
//       <circle cx="12" cy="9" r="2.5" fill="white"/>
//     </svg>
//   `;
//   return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
// }

// function getIcon(color: string): google.maps.Icon | string {
//   const url = pinSvgUrl(color);
//   if ((window as any).google?.maps) {
//     return {
//       url,
//       scaledSize: new google.maps.Size(36, 36),
//       anchor: new google.maps.Point(18, 33),
//     };
//   }
//   return url;
// }

// /* ===== Component ===== */
// export default function GoogleMapComponent({
//   lat,
//   lng,
//   orders,
//   focusOrderId,
//   onFocused,
// }: GoogleMapProps) {
//   const mapRef = useRef<HTMLDivElement | null>(null);
//   const map = useRef<google.maps.Map | null>(null);
//   const [ready, setReady] = useState(false);

//   const markersRef = useRef<google.maps.Marker[]>([]);
//   const orderToMarker = useRef<Map<string, google.maps.Marker>>(new Map());
//   const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

//   const hoppingRef = useRef<google.maps.Marker | null>(null);
//   const hopTimer = useRef<number | null>(null);
//   const HOP_MS = 1400; // duration of one hop (tweak if you want)

//   useEffect(() => {
//     const load = () =>
//       new Promise<void>((resolve, reject) => {
//         if ((window as any).google?.maps?.drawing && (window as any).google?.maps?.geometry) {
//           resolve();
//           return;
//         }
//         const script = document.createElement("script");
//         script.src =
//           "https://maps.googleapis.com/maps/api/js?key=AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k&libraries=places,drawing,geometry";
//         script.async = true;
//         script.onload = () => resolve();
//         script.onerror = () => reject(new Error("Google Maps API load error"));
//         document.body.appendChild(script);
//       });

//     (async () => {
//       await load();
//       map.current = new google.maps.Map(mapRef.current as HTMLDivElement, {
//         center: new google.maps.LatLng(lat, lng),
//         zoom: 12,
//         mapTypeControl: true,
//         streetViewControl: true,
//       });
//       setReady(true);
//     })();

//     return () => {
//       if (hopTimer.current != null) {
//         window.clearTimeout(hopTimer.current);
//         hopTimer.current = null;
//       }
//       if (hoppingRef.current) {
//         hoppingRef.current.setAnimation(null);
//         hoppingRef.current = null;
//       }
//       markersRef.current.forEach((m) => m.setMap(null));
//       markersRef.current = [];
//     };
//   }, [lat, lng]);

//   useEffect(() => {
//     if (!ready || !map.current) return;

//     markersRef.current.forEach((m) => m.setMap(null));
//     markersRef.current = [];
//     orderToMarker.current.clear();

//     const byLoc = new Map<string, OrderLocation[]>();
//     for (const o of orders) {
//       const key = `${o.lat},${o.lng}`;
//       if (!byLoc.has(key)) byLoc.set(key, []);
//       byLoc.get(key)!.push(o);
//     }

//     byLoc.forEach((group, key) => {
//       const visibleGroup = group.filter((o) => !hiddenIds.has(String(o.orderId)));
//       if (visibleGroup.length === 0) return;

//       const [la, ln] = key.split(",");
//       const position = { lat: parseFloat(la), lng: parseFloat(ln) };
//       const title = visibleGroup.map((o) => `${o.orderId}: ${o.customerName}`).join("\n");

//       const marker = new google.maps.Marker({
//         map: map.current!,
//         position,
//         icon: getIcon(DEFAULT_COLOR),
//         title,
//         zIndex: 100,
//       });

//       group.forEach((o) => orderToMarker.current.set(String(o.orderId), marker));

//       markersRef.current.push(marker);
//     });
//   }, [orders, ready, hiddenIds]);


//   // On focus: brief hop animation (same color)
//   useEffect(() => {
//     if (!focusOrderId || !map.current) return;
    
//     const marker = orderToMarker.current.get(String(focusOrderId));
//     if (!marker) return;

//     // stop previous hop
//     if (hoppingRef.current && hoppingRef.current !== marker) {
//       hoppingRef.current.setAnimation(null);
//     }
//     if (hopTimer.current != null) {
//       window.clearTimeout(hopTimer.current);
//       hopTimer.current = null;
//     }

    
//     // start hop
//     marker.setAnimation(google.maps.Animation.BOUNCE);
//     marker.setIcon(getIcon("#FFA726"));
//     hoppingRef.current = marker;

//     // center/zoom a bit
//     const pos = marker.getPosition();
//     if (pos) {
//       map.current.panTo(pos);
//       if ((map.current.getZoom() ?? 12) < 14) map.current.setZoom(14);
//     }

//     // stop hop after a short duration
//     hopTimer.current = window.setTimeout(() => {
//       marker.setAnimation(null);
//       if (hoppingRef.current === marker) hoppingRef.current = null;
//       hopTimer.current = null;
//       onFocused?.();
//     }, HOP_MS);
//   }, [focusOrderId, onFocused]);

//   const handleOrdersRouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.add(String(id)));
//       return next;
//     });
//   };
//   const handleOrdersUnrouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.delete(String(id)));
//       return next;
//     });
//   };
//   const handleClearRouted = () => setHiddenIds(new Set());

//   return (
//     <div style={{ width: "100%", height: "100%", position: "relative" }}>
//       <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
//       {ready && map.current && (
//         <PolygonManager
//           map={map.current}
//           orders={orders}
//           onOrdersRouted={handleOrdersRouted}
//           onOrdersUnrouted={handleOrdersUnrouted}
//           onClearRouted={handleClearRouted}
//         />
//       )}
//     </div>
//   );
// }


// import React, { useEffect, useRef, useState } from "react";
// import PolygonManager from "./PolygonManager";
// import type { RouteForExport } from "./ExportRoutesExcel";

// export interface OrderLocation {
//   lat: number;
//   lng: number;
//   orderId: string;
//   customerName: string;
//   amount: number;
//   createdAt?: Date | string | null;
//   primaryContactNbr?: string | null;
//   taxableAmount?: number;
// }

// export interface GoogleMapProps {
//   lat: number;
//   lng: number;
//   orders: OrderLocation[];
//   /** When set, this order's marker does a brief hop animation */
//   focusOrderId?: string | null;
//   onFocused?: () => void;
//   onRoutesForExportChange?: (routes: RouteForExport[]) => void;
//   totalOrderCount: number; 

//   /** NEW: bump this number when layout changes so we can trigger a google maps "resize" */
//   resizeSignal?: number;
// }

// /* ===== Icon helpers (no google.* at module top-level) ===== */
// const DEFAULT_COLOR = "#2e7d32";

// function pinSvgUrl(color: string): string {
//   const svg = `
//     <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//       <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
//             fill="${color}" stroke="white" stroke-width="1.5"/>
//       <circle cx="12" cy="9" r="2.5" fill="white"/>
//     </svg>
//   `;
//   return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
// }

// function getIcon(color: string): google.maps.Icon | string {
//   const url = pinSvgUrl(color);
//   if ((window as any).google?.maps) {
//     return {
//       url,
//       scaledSize: new google.maps.Size(36, 36),
//       anchor: new google.maps.Point(18, 33),
//     };
//   }
//   return url;
// }

// /* ===== Component ===== */
// export default function GoogleMapComponent({
//   lat,
//   lng,
//   orders,
//   focusOrderId,
//   onFocused,
//   resizeSignal,
//   onRoutesForExportChange,
//   totalOrderCount,
// }: GoogleMapProps) {
//   const mapRef = useRef<HTMLDivElement | null>(null);
//   const map = useRef<google.maps.Map | null>(null);
//   const [ready, setReady] = useState(false);

//   const markersRef = useRef<google.maps.Marker[]>([]);
//   const orderToMarker = useRef<Map<string, google.maps.Marker>>(new Map());
//   const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

//   const hoppingRef = useRef<google.maps.Marker | null>(null);
//   const hopTimer = useRef<number | null>(null);
//   const HOP_MS = 1400; // duration of one hop

//   // Load map once (lat/lng are stable in your usage)
//   useEffect(() => {
//     const load = () =>
//       new Promise<void>((resolve, reject) => {
//         if ((window as any).google?.maps?.drawing && (window as any).google?.maps?.geometry) {
//           resolve();
//           return;
//         }
//         const script = document.createElement("script");
//         script.src =
//           "https://maps.googleapis.com/maps/api/js?key=AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k&libraries=places,drawing,geometry";
//         script.async = true;
//         script.onload = () => resolve();
//         script.onerror = () => reject(new Error("Google Maps API load error"));
//         document.body.appendChild(script);
//       });

//     (async () => {
//       await load();
//       map.current = new google.maps.Map(mapRef.current as HTMLDivElement, {
//         center: new google.maps.LatLng(lat, lng),
//         zoom: 12,
//         mapTypeControl: true,
//         streetViewControl: true,
//       });
//       setReady(true);
//     })();

//     return () => {
//       if (hopTimer.current != null) {
//         window.clearTimeout(hopTimer.current);
//         hopTimer.current = null;
//       }
//       if (hoppingRef.current) {
//         hoppingRef.current.setAnimation(null);
//         hoppingRef.current = null;
//       }
//       markersRef.current.forEach((m) => m.setMap(null));
//       markersRef.current = [];
//     };
//   }, [lat, lng]);

// useEffect(() => {
//   if (!ready || !map.current) return;

//   markersRef.current.forEach((m) => m.setMap(null));
//   markersRef.current = [];
//   orderToMarker.current.clear();

//   const byLoc = new Map<string, OrderLocation[]>();
//   for (const o of orders) {
//     const key = `${o.lat},${o.lng}`;
//     if (!byLoc.has(key)) byLoc.set(key, []);
//     byLoc.get(key)!.push(o);
//   }

//   byLoc.forEach((group, key) => {
//     const visibleGroup = group.filter((o) => !hiddenIds.has(String(o.orderId)));
//     if (visibleGroup.length === 0) return;

//     const [la, ln] = key.split(",");
//     const position = { lat: parseFloat(la), lng: parseFloat(ln) };
//     const title = visibleGroup.map((o) => `${o.orderId}: ${o.customerName}`).join("\n");

//     // ✅ pick color by oldest order in the group
//     let maxDays = 0;
//     visibleGroup.forEach((o) => {
//       if (!o.createdAt) return;
//       const created = new Date(o.createdAt);
//       const diffMs = Date.now() - created.getTime();
//       const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
//       if (diffDays > maxDays) maxDays = diffDays;
//     });

//     let color = DEFAULT_COLOR;
//     if (maxDays <= 3) color = "#2e7d32";   // green
//     else if (maxDays <= 7) color = "#ff9800"; // orange
//     else color = "#d32f2f";   // red

//     const marker = new google.maps.Marker({
//       map: map.current!,
//       position,
//       icon: getIcon(color),
//       title,
//       zIndex: 100,
//     });

//     group.forEach((o) => orderToMarker.current.set(String(o.orderId), marker));
//     markersRef.current.push(marker);
//   });
// }, [orders, ready, hiddenIds]);

//   // Focus: brief hop animation
//   useEffect(() => {
//     if (!focusOrderId || !map.current) return;

//     const marker = orderToMarker.current.get(String(focusOrderId));
//     if (!marker) return;

//     if (hoppingRef.current && hoppingRef.current !== marker) {
//       hoppingRef.current.setAnimation(null);
//     }
//     if (hopTimer.current != null) {
//       window.clearTimeout(hopTimer.current);
//       hopTimer.current = null;
//     }

//     marker.setAnimation(google.maps.Animation.BOUNCE);
//    // marker.setIcon(getIcon("#ff8426ff"));
//     hoppingRef.current = marker;

//     const pos = marker.getPosition();
//     if (pos) {
//       map.current.panTo(pos);
//       if ((map.current.getZoom() ?? 12) < 14) map.current.setZoom(14);
//     }

//     hopTimer.current = window.setTimeout(() => {
//       marker.setAnimation(null);
//       if (hoppingRef.current === marker) hoppingRef.current = null;
//       hopTimer.current = null;
//       onFocused?.();
//     }, HOP_MS);
//   }, [focusOrderId, onFocused]);

//   // 🔧 Resize map when layout changes (split view toggled)
//   useEffect(() => {
//     if (map.current && (window as any).google?.maps) {
//       google.maps.event.trigger(map.current, "resize");
//     }
//   }, [resizeSignal]);

//   const handleOrdersRouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.add(String(id)));
//       return next;
//     });
//   };
//   const handleOrdersUnrouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.delete(String(id)));
//       return next;
//     });
//   };
//   const handleClearRouted = () => setHiddenIds(new Set());

//   return (
//     <div style={{ width: "100%", height: "100%", position: "relative" }}>
//       <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
//       {ready && map.current && (
//         <PolygonManager
//           map={map.current}
//           orders={orders}
//           totalOrderCount={totalOrderCount}
//           onOrdersRouted={handleOrdersRouted}
//           onOrdersUnrouted={handleOrdersUnrouted}
//           onClearRouted={handleClearRouted}
//           onRoutesForExportChange={onRoutesForExportChange}
//         />
//       )}
//     </div>
//   );
// }



// import React, { useEffect, useRef, useState } from "react";
// import PolygonManager, { type PolygonManagerHandle } from "./PolygonManager";
// import type { RouteForExport } from "./ExportRoutesExcel";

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
//   // totalTaxableAmount: number; 
// }

// export interface GoogleMapProps {
//   lat: number;
//   lng: number;
//   orders: OrderLocation[];
//   /** When set, this order's marker does a brief hop animation */
//   focusOrderId?: string | null;
//   onFocused?: () => void;
//   onRoutesForExportChange?: (routes: RouteForExport[]) => void;
//   /** NEW: optimized drivers meta */
//   onOptimizedDriversChange?: (
//     drivers: { driverId: number; driverName: string; orderCount: number ; totalDistanceKm: number;totalTaxableAmount: number; }[]
//   ) => void;
//   totalOrderCount: number;

//   /** NEW: bump this number when layout changes so we can trigger a google maps "resize" */
//   resizeSignal?: number;

//   /** NEW: control ref to reach PolygonManager methods (reverse) */
//   polygonManagerRef?: React.Ref<PolygonManagerHandle>;
// }

// /* ===== Icon helpers (no google.* at module top-level) ===== */
// const DEFAULT_COLOR = "#2e7d32";

// function pinSvgUrl(color: string): string {
//   const svg = `
//     <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//       <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
//             fill="${color}" stroke="white" stroke-width="1.5"/>
//       <circle cx="12" cy="9" r="2.5" fill="white"/>
//     </svg>
//   `;
//   return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
// }

// function getIcon(color: string): google.maps.Icon | string {
//   const url = pinSvgUrl(color);
//   if ((window as any).google?.maps) {
//     return {
//       url,
//       scaledSize: new google.maps.Size(36, 36),
//       anchor: new google.maps.Point(18, 33),
//     };
//   }
//   return url;
// }

// export default function GoogleMapComponent({
//   lat,
//   lng,
//   orders,
//   focusOrderId,
//   onFocused,
//   resizeSignal,
//   onRoutesForExportChange,
//   onOptimizedDriversChange,
//   totalOrderCount,
//   polygonManagerRef,
// }: GoogleMapProps) {
//   const mapRef = useRef<HTMLDivElement | null>(null);
//   const map = useRef<google.maps.Map | null>(null);
//   const [ready, setReady] = useState(false);

//   const markersRef = useRef<google.maps.Marker[]>([]);
//   const orderToMarker = useRef<Map<string, google.maps.Marker>>(new Map());
//   const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

//   const hoppingRef = useRef<google.maps.Marker | null>(null);
//   const hopTimer = useRef<number | null>(null);
//   const HOP_MS = 1400;

//       useEffect(() => {
//   if (orders?.length) {
//     orders.forEach((o) => {
//       if (o.totalDistanceKm != null) {
//         // console.log(`Order ${o.orderId} → Distance: ${o.totalDistanceKm} km`);
//       }
//     });
//   }
// }, [orders]);

//   // Load map once
//   useEffect(() => {
//     const load = () =>
//       new Promise<void>((resolve, reject) => {
//         if ((window as any).google?.maps?.drawing && (window as any).google?.maps?.geometry) {
//           resolve();
//           return;
//         }
//         const script = document.createElement("script");
//         script.src =
//           "https://maps.googleapis.com/maps/api/js?key=AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k&libraries=places,drawing,geometry";
//         script.async = true;
//         script.onload = () => resolve();
//         script.onerror = () => reject(new Error("Google Maps API load error"));
//         document.body.appendChild(script);
//       });

//     (async () => {
//       await load();
//       map.current = new google.maps.Map(mapRef.current as HTMLDivElement, {
//         center: new google.maps.LatLng(lat, lng),
//         zoom: 12,
//         mapTypeControl: true,
//         streetViewControl: true,
//       });
//       setReady(true);
//     })();

//     return () => {
//       if (hopTimer.current != null) {
//         window.clearTimeout(hopTimer.current);
//         hopTimer.current = null;
//       }
//       if (hoppingRef.current) {
//         hoppingRef.current.setAnimation(null);
//         hoppingRef.current = null;
//       }
//       markersRef.current.forEach((m) => m.setMap(null));
//       markersRef.current = [];
//     };
//   }, [lat, lng]);

//   // Draw markers by (lat,lng) group and age color
//   useEffect(() => {
//     if (!ready || !map.current) return;

//     markersRef.current.forEach((m) => m.setMap(null));
//     markersRef.current = [];
//     orderToMarker.current.clear();

//     const byLoc = new Map<string, OrderLocation[]>();
//     for (const o of orders) {
//       const key = `${o.lat},${o.lng}`;
//       if (!byLoc.has(key)) byLoc.set(key, []);
//       byLoc.get(key)!.push(o);
//     }

//     byLoc.forEach((group, key) => {
//       const visibleGroup = group.filter((o) => !hiddenIds.has(String(o.orderId)));
//       if (visibleGroup.length === 0) return;

//       const [la, ln] = key.split(",");
//       const position = { lat: parseFloat(la), lng: parseFloat(ln) };
//       const title = visibleGroup.map((o) => `${o.orderId}: ${o.customerName}`).join("\n");

//       // color by oldest in group
//       let maxDays = 0;
//       visibleGroup.forEach((o) => {
//         if (!o.createdAt) return;
//         const created = new Date(o.createdAt as any);
//         const diffMs = Date.now() - created.getTime();
//         const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
//         if (diffDays > maxDays) maxDays = diffDays;
//       });

//       let color = DEFAULT_COLOR;
//       if (maxDays <= 3) color = "#2e7d32";
//       else if (maxDays <= 7) color = "#ff9800";
//       else color = "#d32f2f";

//       const marker = new google.maps.Marker({
//         map: map.current!,
//         position,
//         icon: getIcon(color),
//         title,
//         zIndex: 100,
//       });

//       group.forEach((o) => orderToMarker.current.set(String(o.orderId), marker));
//       markersRef.current.push(marker);
//     });
//   }, [orders, ready, hiddenIds]);

//   // Focus hop
//   useEffect(() => {
//     if (!focusOrderId || !map.current) return;

//     const marker = orderToMarker.current.get(String(focusOrderId));
//     if (!marker) return;

//     if (hoppingRef.current && hoppingRef.current !== marker) {
//       hoppingRef.current.setAnimation(null);
//     }
//     if (hopTimer.current != null) {
//       window.clearTimeout(hopTimer.current);
//       hopTimer.current = null;
//     }

//     marker.setAnimation(google.maps.Animation.BOUNCE);
//     hoppingRef.current = marker;

//     const pos = marker.getPosition();
//     if (pos) {
//       map.current.panTo(pos);
//       if ((map.current.getZoom() ?? 12) < 14) map.current.setZoom(14);
//     }

//     hopTimer.current = window.setTimeout(() => {
//       marker.setAnimation(null);
//       if (hoppingRef.current === marker) hoppingRef.current = null;
//       hopTimer.current = null;
//       onFocused?.();
//     }, HOP_MS);
//   }, [focusOrderId, onFocused]);

//   // Resize on layout change
//   useEffect(() => {
//     if (map.current && (window as any).google?.maps) {
//       google.maps.event.trigger(map.current, "resize");
//     }
//   }, [resizeSignal]);

//   const handleOrdersRouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.add(String(id)));
//       return next;
//     });
//   };
//   const handleOrdersUnrouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.delete(String(id)));
//       return next;
//     });
//   };
//   const handleClearRouted = () => setHiddenIds(new Set());

//   return (
//     <div style={{ width: "100%", height: "100%", position: "relative" }}>
//       <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
//       {ready && map.current && (
//         <PolygonManager
//           ref={polygonManagerRef}
//           map={map.current}
//           orders={orders}
//           totalOrderCount={totalOrderCount}
//           onOrdersRouted={handleOrdersRouted}
//           onOrdersUnrouted={handleOrdersUnrouted}
//           onClearRouted={handleClearRouted}
//           onRoutesForExportChange={onRoutesForExportChange}
//           // onOptimizedDriversChange={onOptimizedDriversChange}
//   //         onOptimizedDriversChange={(drivers) => {
//   //   console.log("Optimized Drivers with distances:", drivers);
//   //   drivers.forEach((d) => {
//   //     // console.log(
//   //     //   `Driver ${d.driverName} (${d.driverId}) → Distance: ${d.totalDistanceKm ?? 0} km`
//   //     // );
//   //   });
//   //   onOptimizedDriversChange?.(drivers); // keep parent callback working
//   // }}
//   onOptimizedDriversChange={(drivers) => {
//     console.log("Optimized Drivers:", drivers);
//     drivers.forEach((d) => {
//       console.log(
//         `Driver ${d.driverName} (${d.driverId}) → Distance: ${d.totalDistanceKm.toFixed(2)} km, `
//         + `Taxable: ₹${(d.totalTaxableAmount ?? 0).toFixed(2)}`
//       );
//     });
//     onOptimizedDriversChange?.(drivers); // keep forwarding to parent
//   }}
//         />
//       )}
//     </div>
//   );
// }


// import React, { useEffect, useRef, useState } from "react";
// import { createRoot, type Root } from "react-dom/client";
// import PolygonManager, { type PolygonManagerHandle } from "./PolygonManager";
// import type { RouteForExport } from "./ExportRoutesExcel";
// import InfoPopup, { type OrderLocation } from "./InfoPopup";

// /* Re-export so other files can still `import { OrderLocation } from "./GoogleMapComponent"` */
// export type { OrderLocation } from "./InfoPopup";

// /* ===== Icon helpers (no google.* at module top-level) ===== */
// const DEFAULT_COLOR = "#2e7d32";

// function pinSvgUrl(color: string): string {
//   const svg = `
//     <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//       <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
//             fill="${color}" stroke="white" stroke-width="1.5"/>
//       <circle cx="12" cy="9" r="2.5" fill="white"/>
//     </svg>
//   `;
//   return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
// }
// function getIcon(color: string): google.maps.Icon | string {
//   const url = pinSvgUrl(color);
//   if ((window as any).google?.maps) {
//     return {
//       url,
//       scaledSize: new google.maps.Size(36, 36),
//       anchor: new google.maps.Point(18, 33),
//     };
//   }
//   return url;
// }

// /* ===== Props ===== */
// export interface GoogleMapProps {
//   lat: number;
//   lng: number;
//   orders: OrderLocation[];
//   focusOrderId?: string | null;
//   onFocused?: () => void;
//   onRoutesForExportChange?: (routes: RouteForExport[]) => void;
//   onOptimizedDriversChange?: (
//     drivers: {
//       driverId: number;
//       driverName: string;
//       orderCount: number;
//       totalDistanceKm: number;
//       totalTaxableAmount: number;
//     }[]
//   ) => void;
//   totalOrderCount: number;
//   resizeSignal?: number;
//   polygonManagerRef?: React.Ref<PolygonManagerHandle>;
// }

// export default function GoogleMapComponent({
//   lat,
//   lng,
//   orders,
//   focusOrderId,
//   onFocused,
//   resizeSignal,
//   onRoutesForExportChange,
//   onOptimizedDriversChange,
//   totalOrderCount,
//   polygonManagerRef,
// }: GoogleMapProps) {
//   const mapRef = useRef<HTMLDivElement | null>(null);
//   const map = useRef<google.maps.Map | null>(null);
//   const [ready, setReady] = useState(false);

//   const markersRef = useRef<google.maps.Marker[]>([]);
//   const orderToMarker = useRef<Map<string, google.maps.Marker>>(new Map());
//   const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

//   const hoppingRef = useRef<google.maps.Marker | null>(null);
//   const hopTimer = useRef<number | null>(null);
//   const HOP_MS = 1400;

//   // Shared InfoWindow + a mounted React root inside it
//   const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
//   const popupRootRef = useRef<Root | null>(null);
//   const popupDivRef = useRef<HTMLDivElement | null>(null);

//   // Popup state (non-React, we rerender the mounted root manually)
//   const popupSelectedIdRef = useRef<string | null>(null);
//   const popupGroupRef = useRef<OrderLocation[] | null>(null);

//   /* ---------- Loader ---------- */
//   useEffect(() => {
//     const load = () =>
//       new Promise<void>((resolve, reject) => {
//         if (
//           (window as any).google?.maps?.drawing &&
//           (window as any).google?.maps?.geometry
//         ) {
//           resolve();
//           return;
//         }
//         const script = document.createElement("script");
//         script.src =
//           "https://maps.googleapis.com/maps/api/js?key=AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k&libraries=places,drawing,geometry";
//         script.async = true;
//         script.onload = () => resolve();
//         script.onerror = () => reject(new Error("Google Maps API load error"));
//         document.body.appendChild(script);
//       });

//     (async () => {
//       await load();
//       map.current = new google.maps.Map(mapRef.current as HTMLDivElement, {
//         center: new google.maps.LatLng(lat, lng),
//         zoom: 12,
//         mapTypeControl: true,
//         streetViewControl: true,
//       });
//       infoWindowRef.current = new google.maps.InfoWindow();
//       // prepare an empty container for React content
//       popupDivRef.current = document.createElement("div");
//       popupRootRef.current = createRoot(popupDivRef.current);
//       setReady(true);
//     })();

//     return () => {
//       if (hopTimer.current != null) {
//         window.clearTimeout(hopTimer.current);
//         hopTimer.current = null;
//       }
//       if (hoppingRef.current) {
//         hoppingRef.current.setAnimation(null);
//         hoppingRef.current = null;
//       }
//       markersRef.current.forEach((m) => {
//         google.maps.event.clearInstanceListeners(m);
//         m.setMap(null);
//       });
//       markersRef.current = [];
//       orderToMarker.current.clear();

//       if (infoWindowRef.current) {
//         infoWindowRef.current.close();
//         infoWindowRef.current = null;
//       }
//       popupRootRef.current?.unmount();
//       popupRootRef.current = null;
//       popupDivRef.current = null;
//     };
//   }, [lat, lng]);

//   /* ---------- Helpers ---------- */
//   function chooseDefault(group: OrderLocation[]): string {
//     // Default: smallest numeric orderId (customize if needed)
//     const sorted = [...group].sort((a, b) => Number(a.orderId) - Number(b.orderId));
//     return String(sorted[0].orderId);
//   }

//   // Render the InfoPopup with a stable onSelect that only re-renders
//   function renderPopup(group: OrderLocation[]) {
//     if (!popupRootRef.current) return;

//     popupRootRef.current.render(
//       <InfoPopup
//         group={group}
//         selectedId={popupSelectedIdRef.current!}
//         onSelect={(id) => {
//           popupSelectedIdRef.current = id;     // update selection
//           renderPopup(group);                   // re-render UI in-place
//         }}
//       />
//     );
//   }

//   function openPopup(marker: google.maps.Marker, group: OrderLocation[]) {
//     if (!infoWindowRef.current || !map.current || !popupRootRef.current || !popupDivRef.current) return;

//     popupGroupRef.current = group;
//     if (!popupSelectedIdRef.current) {
//       popupSelectedIdRef.current = chooseDefault(group);
//     }

//     renderPopup(group); // mount (or update) the React UI
//     infoWindowRef.current.setContent(popupDivRef.current);
//     infoWindowRef.current.open({ anchor: marker, map: map.current, shouldFocus: false });
//   }

//   /* ---------- Markers ---------- */
//   useEffect(() => {
//     if (!ready || !map.current) return;

//     // Clear old
//     markersRef.current.forEach((m) => {
//       google.maps.event.clearInstanceListeners(m);
//       m.setMap(null);
//     });
//     markersRef.current = [];
//     orderToMarker.current.clear();

//     // Group orders by exact lat,lng
//     const byLoc = new Map<string, OrderLocation[]>();
//     for (const o of orders) {
//       const key = `${o.lat},${o.lng}`;
//       if (!byLoc.has(key)) byLoc.set(key, []);
//       byLoc.get(key)!.push(o);
//     }

//     byLoc.forEach((group, key) => {
//       const visibleGroup = group.filter(o => !hiddenIds.has(String(o.orderId)));
//       if (!visibleGroup.length) return;

//       const [la, ln] = key.split(",");
//       const position = { lat: parseFloat(la), lng: parseFloat(ln) };

//       // Color by oldest in group
//       let maxDays = 0;
//       visibleGroup.forEach((o) => {
//         if (!o.createdAt) return;
//         const created = new Date(o.createdAt as any);
//         const diffMs = Date.now() - created.getTime();
//         const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
//         if (diffDays > maxDays) maxDays = diffDays;
//       });
//       let color = DEFAULT_COLOR;
//       if (maxDays <= 3) color = "#2e7d32";
//       else if (maxDays <= 7) color = "#ff9800";
//       else color = "#d32f2f";

//       const marker = new google.maps.Marker({
//         map: map.current!,
//         position,
//         icon: getIcon(color),
//         zIndex: 100,
//         title: visibleGroup.map(o => `${o.orderId}: ${o.customerName}`).join("\n"),
//       });

//       group.forEach((o) => orderToMarker.current.set(String(o.orderId), marker));
//       markersRef.current.push(marker);

//       // Open popup on click
//       marker.addListener("click", () => {
//         popupSelectedIdRef.current = chooseDefault(visibleGroup); // reset selection on open (optional)
//         openPopup(marker, visibleGroup);

//         const pos = marker.getPosition();
//         if (pos) {
//           map.current!.panTo(pos);
//           if ((map.current!.getZoom() ?? 12) < 14) map.current!.setZoom(14);
//         }
//       });
//     });
//   }, [orders, ready, hiddenIds]);

//   /* ---------- Focus hop + open popup ---------- */
//   useEffect(() => {
//     if (!focusOrderId || !map.current) return;
//     const marker = orderToMarker.current.get(String(focusOrderId));
//     if (!marker) return;

//     if (hoppingRef.current && hoppingRef.current !== marker) {
//       hoppingRef.current.setAnimation(null);
//     }
//     if (hopTimer.current != null) {
//       window.clearTimeout(hopTimer.current);
//       hopTimer.current = null;
//     }

//     marker.setAnimation(google.maps.Animation.BOUNCE);
//     hoppingRef.current = marker;

//     const pos = marker.getPosition();
//     if (pos) {
//       map.current!.panTo(pos);
//       if ((map.current!.getZoom() ?? 12) < 14) map.current!.setZoom(14);
//     }

//     // Open popup with that marker’s group
//     const latR = Number(pos!.lat().toFixed(6));
//     const lngR = Number(pos!.lng().toFixed(6));
//     const groupVisible = orders.filter(
//       (o) =>
//         !hiddenIds.has(String(o.orderId)) &&
//         Number(o.lat.toFixed(6)) === latR &&
//         Number(o.lng.toFixed(6)) === lngR
//     );
//     const groupForPopup =
//       groupVisible.length ? groupVisible : [orders.find(o => String(o.orderId) === String(focusOrderId))!];

//     popupSelectedIdRef.current = chooseDefault(groupForPopup);
//     openPopup(marker, groupForPopup);

//     hopTimer.current = window.setTimeout(() => {
//       marker.setAnimation(null);
//       if (hoppingRef.current === marker) hoppingRef.current = null;
//       hopTimer.current = null;
//       onFocused?.();
//     }, HOP_MS);
//   }, [focusOrderId, onFocused, orders, hiddenIds]);

//   /* ---------- Resize ---------- */
//   useEffect(() => {
//     if (map.current && (window as any).google?.maps) {
//       google.maps.event.trigger(map.current, "resize");
//     }
//   }, [resizeSignal]);

//   /* ---------- Routed/Unrouted handlers ---------- */
//   const handleOrdersRouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.add(String(id)));
//       return next;
//     });
//   };
//   const handleOrdersUnrouted = (orderIds: (string | number)[]) => {
//     setHiddenIds((prev) => {
//       const next = new Set(prev);
//       orderIds.forEach((id) => next.delete(String(id)));
//       return next;
//     });
//   };
//   const handleClearRouted = () => setHiddenIds(new Set());

//   return (
//     <div style={{ width: "100%", height: "100%", position: "relative" }}>
//       <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
//       {ready && map.current && (
//         <PolygonManager
//           ref={polygonManagerRef}
//           map={map.current}
//           orders={orders}
//           totalOrderCount={totalOrderCount}
//           onOrdersRouted={handleOrdersRouted}
//           onOrdersUnrouted={handleOrdersUnrouted}
//           onClearRouted={handleClearRouted}
//           onRoutesForExportChange={onRoutesForExportChange}
//           onOptimizedDriversChange={onOptimizedDriversChange}
//         />
//       )}
//     </div>
//   );
// }


import React, { useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import PolygonManager, { type PolygonManagerHandle } from "./PolygonManager";
import type { RouteForExport } from "./ExportRoutesExcel";
import InfoPopup, { type OrderLocation } from "./InfoPopup";

/* Re-export so older imports still work */
export type { OrderLocation } from "./InfoPopup";

/* ===== Icon helpers ===== */
const DEFAULT_COLOR = "#2e7d32";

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
function getIcon(color: string): google.maps.Icon | string {
  const url = pinSvgUrl(color);
  if ((window as any).google?.maps) {
    return {
      url,
      scaledSize: new google.maps.Size(36, 36),
      anchor: new google.maps.Point(18, 33),
    };
  }
  return url;
}

/* ===== Props ===== */
export interface GoogleMapProps {
  lat: number;
  lng: number;
  orders: OrderLocation[];
  focusOrderId?: string | null;
  onFocused?: () => void;
  onRoutesForExportChange?: (routes: RouteForExport[]) => void;
  onOptimizedDriversChange?: (
    drivers: {
      driverId: number;
      driverName: string;
      orderCount: number;
      totalDistanceKm: number;
      totalTaxableAmount: number;
    }[]
  ) => void;
  totalOrderCount: number;
  resizeSignal?: number;
  polygonManagerRef?: React.Ref<PolygonManagerHandle>;
}

export default function GoogleMapComponent({
  lat,
  lng,
  orders,
  focusOrderId,
  onFocused,
  resizeSignal,
  onRoutesForExportChange,
  onOptimizedDriversChange,
  totalOrderCount,
  polygonManagerRef,
}: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const map = useRef<google.maps.Map | null>(null);
  const [ready, setReady] = useState(false);

  const markersRef = useRef<google.maps.Marker[]>([]);
  const orderToMarker = useRef<Map<string, google.maps.Marker>>(new Map());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

  const hoppingRef = useRef<google.maps.Marker | null>(null);
  const hopTimer = useRef<number | null>(null);
  const HOP_MS = 1400;

  // InfoWindow with a React root mounted inside
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const popupRootRef = useRef<Root | null>(null);
  const popupDivRef = useRef<HTMLDivElement | null>(null);

  // Popup state (refs so we can re-render without React state)
  const popupSelectedIdRef = useRef<string | null>(null);
  const popupGroupRef = useRef<OrderLocation[] | null>(null);

  /* ---------- Loader ---------- */
  useEffect(() => {
    const load = () =>
      new Promise<void>((resolve, reject) => {
        if (
          (window as any).google?.maps?.drawing &&
          (window as any).google?.maps?.geometry
        ) {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.src =
          "https://maps.googleapis.com/maps/api/js?key=AIzaSyAoYLkna0JudEVB9imblFTHGJwGLYyw0_k&libraries=places,drawing,geometry";
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Google Maps API load error"));
        document.body.appendChild(script);
      });

    (async () => {
      await load();
      map.current = new google.maps.Map(mapRef.current as HTMLDivElement, {
        center: new google.maps.LatLng(lat, lng),
        zoom: 12,
        mapTypeControl: true,
        streetViewControl: true,
      });
      infoWindowRef.current = new google.maps.InfoWindow();
      popupDivRef.current = document.createElement("div");
      popupRootRef.current = createRoot(popupDivRef.current);
      setReady(true);
    })();

    return () => {
      if (hopTimer.current != null) window.clearTimeout(hopTimer.current);
      if (hoppingRef.current) hoppingRef.current.setAnimation(null);

      markersRef.current.forEach((m) => {
        google.maps.event.clearInstanceListeners(m);
        m.setMap(null);
      });
      markersRef.current = [];
      orderToMarker.current.clear();

      infoWindowRef.current?.close();
      infoWindowRef.current = null;
      popupRootRef.current?.unmount();
      popupRootRef.current = null;
      popupDivRef.current = null;
    };
  }, [lat, lng]);

  /* ---------- Helpers ---------- */
  function chooseDefault(group: OrderLocation[]): string {
    // Default: smallest numeric orderId (customize if you want different)
    const sorted = [...group].sort((a, b) => Number(a.orderId) - Number(b.orderId));
    return String(sorted[0].orderId);
  }

  /** Render the React popup with a stable onSelect that only re-renders */
  function renderPopup(group: OrderLocation[]) {
    if (!popupRootRef.current) return;

    popupRootRef.current.render(
      <InfoPopup
        group={group}
        selectedId={popupSelectedIdRef.current!}
        onSelect={(id) => {
          popupSelectedIdRef.current = id;   // single click updates selection
          renderPopup(group);                 // re-render content in-place
        }}
      />
    );
  }

  function openPopup(
    marker: google.maps.Marker,
    group: OrderLocation[],
    initialSelectedId?: string | null
  ) {
    if (!infoWindowRef.current || !map.current || !popupRootRef.current || !popupDivRef.current) return;

    popupGroupRef.current = group;

    if (initialSelectedId && group.some(o => String(o.orderId) === String(initialSelectedId))) {
      popupSelectedIdRef.current = String(initialSelectedId);
    } else {
      const keepCurrent =
        popupSelectedIdRef.current &&
        group.some(o => String(o.orderId) === String(popupSelectedIdRef.current));
      if (!keepCurrent) {
        popupSelectedIdRef.current = chooseDefault(group);
      }
    }

    renderPopup(group);
    infoWindowRef.current.setContent(popupDivRef.current);
    infoWindowRef.current.open({ anchor: marker, map: map.current, shouldFocus: false });
  }

  /* ---------- Markers ---------- */
  useEffect(() => {
    if (!ready || !map.current) return;

    // Clear old
    markersRef.current.forEach((m) => {
      google.maps.event.clearInstanceListeners(m);
      m.setMap(null);
    });
    markersRef.current = [];
    orderToMarker.current.clear();

    // Group orders by exact lat,lng
    const byLoc = new Map<string, OrderLocation[]>();
    for (const o of orders) {
      const key = `${o.lat},${o.lng}`;
      if (!byLoc.has(key)) byLoc.set(key, []);
      byLoc.get(key)!.push(o);
    }

    byLoc.forEach((group, key) => {
      const visibleGroup = group.filter(o => !hiddenIds.has(String(o.orderId)));
      if (!visibleGroup.length) return;

      const [la, ln] = key.split(",");
      const position = { lat: parseFloat(la), lng: parseFloat(ln) };

      // Color by oldest in group
      let maxDays = 0;
      visibleGroup.forEach((o) => {
        if (!o.createdAt) return;
        const created = new Date(o.createdAt as any);
        const diffMs = Date.now() - created.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays > maxDays) maxDays = diffDays;
      });
      let color = DEFAULT_COLOR;
      if (maxDays <= 3) color = "#2e7d32";
      else if (maxDays <= 7) color = "#ff9800";
      else color = "#d32f2f";

      const marker = new google.maps.Marker({
        map: map.current!,
        position,
        icon: getIcon(color),
        zIndex: 100,
        title: visibleGroup.map(o => `${o.orderId}: ${o.customerName}`).join("\n"),
      });

      group.forEach((o) => orderToMarker.current.set(String(o.orderId), marker));
      markersRef.current.push(marker);

      // Direct marker click → use default for that group
      marker.addListener("click", () => {
        openPopup(marker, visibleGroup, undefined);

        const pos = marker.getPosition();
        if (pos) {
          map.current!.panTo(pos);
          if ((map.current!.getZoom() ?? 12) < 14) map.current!.setZoom(14);
        }
      });
    });
  }, [orders, ready, hiddenIds]);

  /* ---------- Focus hop + open popup (from right panel, etc.) ---------- */
  useEffect(() => {
    if (!focusOrderId || !map.current) return;
    const marker = orderToMarker.current.get(String(focusOrderId));
    if (!marker) return;

    // stop previous animation
    if (hoppingRef.current && hoppingRef.current !== marker) {
      hoppingRef.current.setAnimation(null);
    }
    if (hopTimer.current != null) {
      window.clearTimeout(hopTimer.current);
      hopTimer.current = null;
    }

    // bounce + pan
    marker.setAnimation(google.maps.Animation.BOUNCE);
    hoppingRef.current = marker;

    const pos = marker.getPosition();
    if (pos) {
      map.current!.panTo(pos);
      if ((map.current!.getZoom() ?? 12) < 14) map.current!.setZoom(14);
    }

    // find the group at this marker and open with the focused id preselected
    const latR = Number(pos!.lat().toFixed(6));
    const lngR = Number(pos!.lng().toFixed(6));
    const groupVisible = orders.filter(
      (o) =>
        !hiddenIds.has(String(o.orderId)) &&
        Number(o.lat.toFixed(6)) === latR &&
        Number(o.lng.toFixed(6)) === lngR
    );
    const groupForPopup =
      groupVisible.length
        ? groupVisible
        : [orders.find(o => String(o.orderId) === String(focusOrderId))!];

    openPopup(marker, groupForPopup, String(focusOrderId));

    hopTimer.current = window.setTimeout(() => {
      marker.setAnimation(null);
      if (hoppingRef.current === marker) hoppingRef.current = null;
      hopTimer.current = null;
      onFocused?.();
    }, HOP_MS);
  }, [focusOrderId, onFocused, orders, hiddenIds]);

  /* ---------- Resize ---------- */
  useEffect(() => {
    if (map.current && (window as any).google?.maps) {
      google.maps.event.trigger(map.current, "resize");
    }
  }, [resizeSignal]);

  /* ---------- Routed/Unrouted handlers ---------- */
  const handleOrdersRouted = (orderIds: (string | number)[]) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      orderIds.forEach((id) => next.add(String(id)));
      return next;
    });
  };
  const handleOrdersUnrouted = (orderIds: (string | number)[]) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      orderIds.forEach((id) => next.delete(String(id)));
      return next;
    });
  };
  const handleClearRouted = () => setHiddenIds(new Set());

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
      {ready && map.current && (
        <PolygonManager
          ref={polygonManagerRef}
          map={map.current}
          orders={orders}
          totalOrderCount={totalOrderCount}
          onOrdersRouted={handleOrdersRouted}
          onOrdersUnrouted={handleOrdersUnrouted}
          onClearRouted={handleClearRouted}
          onRoutesForExportChange={onRoutesForExportChange}
          onOptimizedDriversChange={onOptimizedDriversChange}
        />
      )}
    </div>
  );
}
