
// import React, { useEffect, useRef, useState } from "react";
// import type { OrderLocation } from "./GoogleMapComponent";

// import {
//   getOptimizedRoutesForDrivers,
//   OrderLocationWithSeq,
//   OptimizedDriverRoute,
// } from "./getOptimizedRoute";

// import {
//   seqVal,
//   clusterByDistance,
//   buildMarkerDefsContiguous,
//   drawChainedDirectionsAsPolyline,
//   routeOnce,
//   MarkerDef,
//   DEFAULT_CLUSTER_TOLERANCE_M,
// } from "./MapRouteUtils";

// import ExportRoutesExcel from "./ExportRoutesExcel";
// import BigDrawingControls from "./BigDrawingControls";

// const DRIVER_COLORS = ["#e11d48"]; // fallback if backend doesn't send a color

// function makeDepotIcon(kind: "start" | "end", color: string): google.maps.Symbol {
//   return {
//     path:
//       kind === "start"
//         ? google.maps.SymbolPath.BACKWARD_CLOSED_ARROW
//         : google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
//     fillColor: color,
//     fillOpacity: 1,
//     strokeColor: "#333",
//     strokeWeight: 1,
//     scale: 6,
//   };
// }

// type PolygonRoute = {
//   polygon: google.maps.Polygon;
//   driverId: number;
//   driverName: string;
//   color: string;
//   phonenumber?: string;
//   directionsRenderers?: google.maps.DirectionsRenderer[];
//   polyline?: google.maps.Polyline;
//   markers: google.maps.Marker[];
//   ordersInRoute: OrderLocationWithSeq[];
// };

// interface PolygonManagerProps {
//   map: google.maps.Map;
//   orders: OrderLocation[];
//   onOrdersRouted?: (orderIds: (string | number)[]) => void;
//   onOrdersUnrouted?: (orderIds: (string | number)[]) => void;
//   onClearRouted?: () => void;
// }

// export default function PolygonManager({
//   map,
//   orders,
//   onOrdersRouted,
//   onOrdersUnrouted,
//   onClearRouted,
// }: PolygonManagerProps) {
//   const dmRef = useRef<google.maps.drawing.DrawingManager | null>(null);
//   const overlayListenerRef = useRef<google.maps.MapsEventListener | null>(null);

//   const ordersRef = useRef<OrderLocation[]>(orders);
//   useEffect(() => {
//     ordersRef.current = orders;
//   }, [orders]);

//   const [polygonRoutes, setPolygonRoutes] = useState<PolygonRoute[]>([]);
//   const polygonRoutesRef = useRef<PolygonRoute[]>([]);
//   useEffect(() => {
//     polygonRoutesRef.current = polygonRoutes;
//   }, [polygonRoutes]);

//     const STORE_LOCATIONS = [
//   { lat: 12.9593743, lng: 77.5168123 },
//   { lat: 12.437657, lng: 76.3427597 },
//   { lat: 12.2724, lng: 76.6711 },
// ];

// function storeIcon(): google.maps.Icon {
//   return {
//     url: "data:image/svg+xml;utf-8," + encodeURIComponent(`
//       <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//         <circle cx="12" cy="12" r="11" fill="#FFA726" stroke="#333" stroke-width="1.5"/>
//         <path d="M7 9h10l-1.5 5h-7z" fill="#fff" stroke="#333" stroke-width="1.5"/>
//         <circle cx="10" cy="16" r="1" fill="#333"/>
//         <circle cx="14" cy="16" r="1" fill="#333"/>
//       </svg>
//     `),
//     scaledSize: new google.maps.Size(36, 36),
//     anchor: new google.maps.Point(18, 33),
//   };
// }


// STORE_LOCATIONS.forEach((store, idx) => {
//   new google.maps.Marker({
//     map: map,
//     position: store,
//     icon: storeIcon(),
//     //title: `Store #${idx + 1}`,
//     zIndex: 2000,
//   });
// });
  

//   useEffect(() => {
//     if (!google?.maps?.drawing || !google?.maps?.geometry?.poly) {
//       console.error("Google Maps libraries missing. Load with `libraries=drawing,geometry`.");
//       return;
//     }

//     if (!dmRef.current) {
//       dmRef.current = new google.maps.drawing.DrawingManager({
//         drawingControl: false,
//         drawingMode: null,
//         polygonOptions: {
//           fillColor: "#ff4d4f",
//           fillOpacity: 0.2,
//           strokeWeight: 2,
//           clickable: true,
//           editable: true,
//           zIndex: 1,
//         },
//       });
//       dmRef.current.setMap(map);

//       overlayListenerRef.current = google.maps.event.addListener(
//         dmRef.current,
//         "overlaycomplete",
//         async (event: google.maps.drawing.OverlayCompleteEvent) => {
//           const drawnPolygon = event.overlay as google.maps.Polygon;

//           dmRef.current!.setOptions({ drawingMode: null });

//           // avoid re-routing already assigned orders
//           const already = new Set<string | number>();
//           polygonRoutesRef.current.forEach((route) =>
//             route.ordersInRoute.forEach((o) => {
//               const id = (o.orderId as string | number) ?? `${o.lat},${o.lng}`;
//               already.add(id);
//             })
//           );

//           // candidates: inside polygon and not already assigned
//           const inside = ordersRef.current.filter((order: any) => {
//             const isInside = google.maps.geometry.poly.containsLocation(
//               new google.maps.LatLng(order.lat, order.lng),
//               drawnPolygon
//             );
//             const id = (order.orderId as string | number) ?? `${order.lat},${order.lng}`;
//             return isInside && !already.has(id);
//           });

//           if (inside.length < 2) {
//             alert("Select at least 2 delivery points.");
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const driverRoutes: OptimizedDriverRoute[] | null =
//             await getOptimizedRoutesForDrivers(inside);

//           if (!driverRoutes || driverRoutes.length === 0) {
//             alert("No valid route.");
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const newEntries: PolygonRoute[] = [];

//           for (let i = 0; i < driverRoutes.length; i++) {
//             const { driverId, driverName, stops, start, end, phonenumber } = driverRoutes[i];
//             if (!stops || stops.length < 2) {
//               console.warn(`Driver ${driverName} has no/insufficient stops; skipping.`);
//               continue;
//             }

//             const color = driverRoutes[i].color || DRIVER_COLORS[i % DRIVER_COLORS.length];

//             const sortedRoute = [...stops].sort((a, b) => seqVal(a) - seqVal(b));

//             const depotStart = start ?? { lat: sortedRoute[0].lat, lng: sortedRoute[0].lng };
//             const depotEnd =
//               end ?? { lat: sortedRoute[sortedRoute.length - 1].lat, lng: sortedRoute[sortedRoute.length - 1].lng };

//             const clusters = clusterByDistance(sortedRoute, DEFAULT_CLUSTER_TOLERANCE_M);
//             const markerDefs: MarkerDef[] = buildMarkerDefsContiguous(clusters);

//             const markers: google.maps.Marker[] = markerDefs.map((g) => {
//               return new google.maps.Marker({
//                 position: g.pos,
//                 label: { text: g.label, color: "white", fontWeight: "bold" },
//                 title: `${driverName} • ${g.title}`,
//                 zIndex: 100,
//                 map,
//               });
//             });

//             const startMarker = new google.maps.Marker({
//               position: depotStart,
//               icon: makeDepotIcon("start", color),
//               label: { text: "S", color: "white", fontWeight: "bold" },
//               title: `${driverName} • Start${phonenumber ? " • " + phonenumber : ""}`,
//               zIndex: 1000,
//               map,
//             });

//             const endMarker = new google.maps.Marker({
//               position: depotEnd,
//               icon: makeDepotIcon("end", color),
//               label: { text: "E", color: "white", fontWeight: "bold" },
//               title: `${driverName} • End${phonenumber ? " • " + phonenumber : ""}`,
//               zIndex: 1000,
//               map,
//             });

//             markers.push(startMarker, endMarker);

//             try {
//               const stopCoords = sortedRoute.map((s) => ({ lat: s.lat, lng: s.lng }));
//               const origin = depotStart;
//               const destination = depotEnd;

//               const same = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
//                 Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

//               const prunedStops = stopCoords.filter((c, idx, arr) => {
//                 if (idx === 0 && same(c, origin)) return false;
//                 if (idx === arr.length - 1 && same(c, destination)) return false;
//                 return true;
//               });

//               const totalPoints = prunedStops.length + 2;

//               if (totalPoints <= 25) {
//                 const waypoints = prunedStops.map((c) => ({
//                   location: new google.maps.LatLng(c.lat, c.lng),
//                   stopover: true,
//                 }));

//                 const directionsRenderer = new google.maps.DirectionsRenderer({
//                   suppressMarkers: true,
//                   preserveViewport: true,
//                   map,
//                   polylineOptions: {
//                     strokeColor: color,
//                     strokeOpacity: 0.95,
//                     strokeWeight: 5,
//                   },
//                 });

//                 const ds = new google.maps.DirectionsService();
//                 const result = await routeOnce(ds, {
//                   origin: new google.maps.LatLng(origin.lat, origin.lng),
//                   destination: new google.maps.LatLng(destination.lat, destination.lng),
//                   waypoints,
//                   optimizeWaypoints: false,
//                   travelMode: google.maps.TravelMode.DRIVING,
//                 });

//                 directionsRenderer.setDirections(result);

//                 newEntries.push({
//                   polygon: drawnPolygon,
//                   driverId,
//                   driverName,
//                   color,
//                   phonenumber,
//                   directionsRenderers: [directionsRenderer],
//                   markers,
//                   ordersInRoute: sortedRoute,
//                 });
//               } else {
//                 const fullPath = [origin, ...prunedStops, destination];
//                 const polyline = await drawChainedDirectionsAsPolyline(map, fullPath);
//                 polyline.setOptions({
//                   strokeColor: color,
//                   strokeOpacity: 0.95,
//                   strokeWeight: 5,
//                 });

//                 newEntries.push({
//                   polygon: drawnPolygon,
//                   driverId,
//                   driverName,
//                   color,
//                   phonenumber,
//                   polyline,
//                   markers,
//                   ordersInRoute: sortedRoute,
//                 });
//               }
//             } catch (err) {
//               console.error(err);
//               alert(`Couldn't draw the route for ${driverName}.`);
//               markers.forEach((m) => m.setMap(null));
//             }
//           }

//           if (newEntries.length === 0) {
//             drawnPolygon.setMap(null);
//             return;
//           }

//           // ✅ Hide only the orders that are actually in the optimized routes.
//           // Any points inside the polygon but NOT returned will stay as green base pins.
//           const includedIds = new Set<string | number>();
//           newEntries.forEach((e) =>
//             e.ordersInRoute.forEach((o) => {
//               if (o.orderId != null) includedIds.add(o.orderId as any);
//             })
//           );
//           onOrdersRouted?.(Array.from(includedIds));

//           setPolygonRoutes((prev) => [...prev, ...newEntries]);

//           // Right-click polygon to remove everything attached to it
//           drawnPolygon.addListener("rightclick", () => {
//             setPolygonRoutes((routes) => {
//               const removedIds: (string | number)[] = [];
//               const remaining = routes.filter((route) => {
//                 const isThis = route.polygon === drawnPolygon;
//                 if (isThis) {
//                   route.directionsRenderers?.forEach((dr) => dr.setMap(null));
//                   route.polyline?.setMap(null);
//                   route.markers.forEach((m) => m.setMap(null));
//                   route.polygon.setMap(null);
//                   route.ordersInRoute.forEach((o) => {
//                     if (o.orderId != null) removedIds.push(o.orderId as any);
//                   });
//                 }
//                 return !isThis;
//               });
//               if (removedIds.length) onOrdersUnrouted?.(removedIds);
//               return remaining;
//             });
//           });
//         }
//       );
//     }

//     return () => {
//       if (overlayListenerRef.current) {
//         google.maps.event.removeListener(overlayListenerRef.current);
//         overlayListenerRef.current = null;
//       }
//     };
//   }, [map]);

//   useEffect(() => {
//     if (!dmRef.current || !map) return;
//     dmRef.current.setMap(map);
//     setTimeout(() => google.maps.event.trigger(map, "resize"), 100);
//   }, [map]);

//   const clearAllPolygons = () => {
//     const allIds: (string | number)[] = [];
//     polygonRoutes.forEach(({ polygon, directionsRenderers, polyline, markers, ordersInRoute }) => {
//       polygon.setMap(null);
//       directionsRenderers?.forEach((dr) => dr.setMap(null));
//       polyline?.setMap(null);
//       markers.forEach((m) => m.setMap(null));
//       ordersInRoute.forEach((o) => {
//         if (o.orderId != null) allIds.push(o.orderId as any);
//       });
//     });
//     setPolygonRoutes([]);
//     if (allIds.length) onOrdersUnrouted?.(allIds);
//     onClearRouted?.();
//   };

//   return (
//     <>
//       {dmRef.current && (
//         <BigDrawingControls
//           map={map}
//           drawingManager={dmRef.current}
//           size={60}
//           position={google.maps.ControlPosition.TOP_CENTER}
//         />
//       )}

//       <button
//         onClick={clearAllPolygons}
//         style={{
//           position: "absolute",
//           top: 10,
//           right: 10,
//           zIndex: 3,
//           backgroundColor: "#ce880fff",
//           color: "white",
//           border: "none",
//           borderRadius: 4,
//           padding: "6px 12px",
//           marginRight: 60,
//           cursor: "pointer",
//           fontWeight: "bold",
//         }}
//       >
//         Clear All Routes
//       </button>

//       <ExportRoutesExcel
//         routes={polygonRoutes.map((r) => ({
//           driverName: r.driverName,
//           phonenumber: r.phonenumber,
//           ordersInRoute: r.ordersInRoute.map((o) => ({
//             orderId: (o as any).orderId,
//             sequence: (o as any).sequence as number | undefined,
//           })),
//         }))}
//         fileName={`Driver_Route_${new Date().toISOString().slice(0, 10)}.xlsx`}
//         style={{
//           position: "absolute",
//           top: 10,
//           right: 200,
//           zIndex: 3,
//         }}
//       />
//     </>
//   );
// }


// import React, { useEffect, useRef, useState } from "react";
// import type { OrderLocation } from "./GoogleMapComponent";

// import {
//   getOptimizedRoutesForDrivers,
//   OrderLocationWithSeq,
//   OptimizedDriverRoute,
// } from "./getOptimizedRoute";

// import {
//   seqVal,
//   clusterByDistance,
//   buildMarkerDefsContiguous,
//   drawChainedDirectionsAsPolyline,
//   routeOnce,
//   MarkerDef,
//   DEFAULT_CLUSTER_TOLERANCE_M,
// } from "./MapRouteUtils";

// import ExportRoutesExcel from "./ExportRoutesExcel";
// import BigDrawingControls from "./BigDrawingControls";
// import { Button } from "primereact/button";
// import type { RouteForExport } from "./ExportRoutesExcel";

// const DRIVER_COLORS = ["#e11d48"]; // fallback if backend doesn't send a color

// function makeDepotIcon(kind: "start" | "end", color: string): google.maps.Symbol {
//   return {
//     path:
//       kind === "start"
//         ? google.maps.SymbolPath.BACKWARD_CLOSED_ARROW
//         : google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
//     fillColor: color,
//     fillOpacity: 1,
//     strokeColor: "#333",
//     strokeWeight: 1,
//     scale: 6,
//   };
// }

// type PolygonRoute = {
//   polygon: google.maps.Polygon;
//   driverId: number;
//   driverName: string;
//   color: string;
//   phonenumber?: string;
//   directionsRenderers?: google.maps.DirectionsRenderer[];
//   polyline?: google.maps.Polyline;
//   markers: google.maps.Marker[];
//   ordersInRoute: OrderLocationWithSeq[];
// };

// interface PolygonManagerProps {
//   map: google.maps.Map;
//   orders: OrderLocation[];
//   onOrdersRouted?: (orderIds: (string | number)[]) => void;
//   onOrdersUnrouted?: (orderIds: (string | number)[]) => void;
//   onClearRouted?: () => void;
//   onRoutesForExportChange?: (routes: RouteForExport[]) => void; 
// }

// export default function PolygonManager({
//   map,
//   orders,
//   onOrdersRouted,
//   onOrdersUnrouted,
//   onClearRouted,
// }: PolygonManagerProps) {
//   const dmRef = useRef<google.maps.drawing.DrawingManager | null>(null);
//   const [drawingManager, setDrawingManager] =
//     useState<google.maps.drawing.DrawingManager | null>(null);

//   const overlayListenerRef = useRef<google.maps.MapsEventListener | null>(null);

//   const ordersRef = useRef<OrderLocation[]>(orders);
//   useEffect(() => {
//     ordersRef.current = orders;
//   }, [orders]);

//   const [polygonRoutes, setPolygonRoutes] = useState<PolygonRoute[]>([]);
//   const polygonRoutesRef = useRef<PolygonRoute[]>([]);
//   useEffect(() => {
//     polygonRoutesRef.current = polygonRoutes;
//   }, [polygonRoutes]);

//   useEffect(() => {
//     const STORE_LOCATIONS = [
//       { lat: 12.9593743, lng: 77.5168123 },
//       { lat: 12.437657, lng: 76.3427597 },
//       { lat: 12.2724, lng: 76.6711 },
//     ];
//     const storeMarkers: google.maps.Marker[] = [];

//     function storeIcon(): google.maps.Icon {
//       return {
//         url:
//           "data:image/svg+xml;utf-8," +
//           encodeURIComponent(`
//             <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//               <circle cx="12" cy="12" r="11" fill="#FFA726" stroke="#333" stroke-width="1.5"/>
//               <path d="M7 9h10l-1.5 5h-7z" fill="#fff" stroke="#333" stroke-width="1.5"/>
//               <circle cx="10" cy="16" r="1" fill="#333"/>
//               <circle cx="14" cy="16" r="1" fill="#333"/>
//             </svg>
//           `),
//         scaledSize: new google.maps.Size(36, 36),
//         anchor: new google.maps.Point(18, 33),
//       };
//     }

//     STORE_LOCATIONS.forEach((store) => {
//       storeMarkers.push(
//         new google.maps.Marker({
//           map,
//           position: store,
//           icon: storeIcon(),
//           zIndex: 2000,
//         })
//       );
//     });

//     return () => {
//       storeMarkers.forEach((m) => m.setMap(null));
//     };
//   }, [map]);

//   useEffect(() => {
//     if (!google?.maps?.drawing || !google?.maps?.geometry?.poly) {
//       console.error("Google Maps libraries missing. Load with `libraries=drawing,geometry`.");
//       return;
//     }

//     if (!dmRef.current) {
//       dmRef.current = new google.maps.drawing.DrawingManager({
//         drawingControl: false,
//         drawingMode: null,
//         polygonOptions: {
//           fillColor: "#ff4d4f",
//           fillOpacity: 0.2,
//           strokeWeight: 2,
//           clickable: true,
//           editable: true,
//           zIndex: 1,
//         },
//       });
//     }
//     dmRef.current.setMap(map);
//     setDrawingManager(dmRef.current); // <-- this makes the controls render immediately

//     // attach overlaycomplete once
//     if (!overlayListenerRef.current) {
//       overlayListenerRef.current = google.maps.event.addListener(
//         dmRef.current,
//         "overlaycomplete",
//         async (event: google.maps.drawing.OverlayCompleteEvent) => {
//           const drawnPolygon = event.overlay as google.maps.Polygon;

//           dmRef.current!.setOptions({ drawingMode: null });

//           // avoid re-routing already assigned orders
//           const already = new Set<string | number>();
//           polygonRoutesRef.current.forEach((route) =>
//             route.ordersInRoute.forEach((o) => {
//               const id = (o.orderId as string | number) ?? `${o.lat},${o.lng}`;
//               already.add(id);
//             })
//           );

//           // candidates: inside polygon and not already assigned
//           const inside = ordersRef.current.filter((order: any) => {
//             const isInside = google.maps.geometry.poly.containsLocation(
//               new google.maps.LatLng(order.lat, order.lng),
//               drawnPolygon
//             );
//             const id = (order.orderId as string | number) ?? `${order.lat},${order.lng}`;
//             return isInside && !already.has(id);
//           });

//           if (inside.length < 2) {
//             alert("Select at least 2 delivery points.");
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const driverRoutes: OptimizedDriverRoute[] | null =
//             await getOptimizedRoutesForDrivers(inside);

//           if (!driverRoutes || driverRoutes.length === 0) {
//             alert("No valid route.");
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const newEntries: PolygonRoute[] = [];

//           for (let i = 0; i < driverRoutes.length; i++) {
//             const { driverId, driverName, stops, start, end, phonenumber } = driverRoutes[i];
//             if (!stops || stops.length < 2) {
//               console.warn(`Driver ${driverName} has no/insufficient stops; skipping.`);
//               continue;
//             }

//             const color = driverRoutes[i].color || DRIVER_COLORS[i % DRIVER_COLORS.length];
//             const sortedRoute = [...stops].sort((a, b) => seqVal(a) - seqVal(b));

//             const depotStart = start ?? { lat: sortedRoute[0].lat, lng: sortedRoute[0].lng };
//             const depotEnd =
//               end ?? { lat: sortedRoute[sortedRoute.length - 1].lat, lng: sortedRoute[sortedRoute.length - 1].lng };

//             const clusters = clusterByDistance(sortedRoute, DEFAULT_CLUSTER_TOLERANCE_M);
//             const markerDefs: MarkerDef[] = buildMarkerDefsContiguous(clusters);

//             function makeStopIcon(color: string): google.maps.Icon {
//                 const svg = `
//                   <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
//                     <!-- pin -->
//                     <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
//                           fill="${color}" stroke="#333" stroke-width="1.2"/>
//                     <!-- subtle inner dot -->
//                     <circle cx="12" cy="9.8" r="3.4" fill="${color}" />
//                   </svg>`;
//                 return {
//                   url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg),
//                   scaledSize: new google.maps.Size(36, 36),
//                   anchor: new google.maps.Point(18, 34),       // bottom tip of the pin
//                   labelOrigin: new google.maps.Point(12, 11),  // center of the bulb for the text (1+1, 3+1, etc.)
//                 };
//              }   
             
//             const markers: google.maps.Marker[] = markerDefs.map((g) => {
//               return new google.maps.Marker({
//                 position: g.pos,
//                 icon: makeStopIcon(color),  
//                 label: { text: g.label, color: "white", fontWeight: "bold" },
//                 title: `${driverName} • ${g.title}`,
//                 zIndex: 100,
//                 map,
//               });
//             });

//             const startMarker = new google.maps.Marker({
//               position: depotStart,
//               icon: makeDepotIcon("start", color),
//               label: { text: "S", color: "white", fontWeight: "bold" },
//               title: `${driverName} • Start${phonenumber ? " • " + phonenumber : ""}`,
//               zIndex: 1000,
//               map,
//             });

//             const endMarker = new google.maps.Marker({
//               position: depotEnd,
//               icon: makeDepotIcon("end", color),
//               label: { text: "E", color: "white", fontWeight: "bold" },
//               title: `${driverName} • End${phonenumber ? " • " + phonenumber : ""}`,
//               zIndex: 1000,
//               map,
//             });

//             markers.push(startMarker, endMarker);

//             try {
//               const stopCoords = sortedRoute.map((s) => ({ lat: s.lat, lng: s.lng }));
//               const origin = depotStart;
//               const destination = depotEnd;

//               const same = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
//                 Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

//               const prunedStops = stopCoords.filter((c, idx, arr) => {
//                 if (idx === 0 && same(c, origin)) return false;
//                 if (idx === arr.length - 1 && same(c, destination)) return false;
//                 return true;
//               });

//               const totalPoints = prunedStops.length + 2;

//               if (totalPoints <= 25) {
//                 const waypoints = prunedStops.map((c) => ({
//                   location: new google.maps.LatLng(c.lat, c.lng),
//                   stopover: true,
//                 }));

//                 const directionsRenderer = new google.maps.DirectionsRenderer({
//                   suppressMarkers: true,
//                   preserveViewport: true,
//                   map,
//                   polylineOptions: {
//                     strokeColor: color,
//                     strokeOpacity: 0.95,
//                     strokeWeight: 5,
//                   },
//                 });

//                 const ds = new google.maps.DirectionsService();
//                 const result = await routeOnce(ds, {
//                   origin: new google.maps.LatLng(origin.lat, origin.lng),
//                   destination: new google.maps.LatLng(destination.lat, destination.lng),
//                   waypoints,
//                   optimizeWaypoints: false,
//                   travelMode: google.maps.TravelMode.DRIVING,
//                 });

//                 directionsRenderer.setDirections(result);

//                 newEntries.push({
//                   polygon: drawnPolygon,
//                   driverId,
//                   driverName,
//                   color,
//                   phonenumber,
//                   directionsRenderers: [directionsRenderer],
//                   markers,
//                   ordersInRoute: sortedRoute,
//                 });
//               } else {
//                 const fullPath = [origin, ...prunedStops, destination];
//                 const polyline = await drawChainedDirectionsAsPolyline(map, fullPath);
//                 polyline.setOptions({
//                   strokeColor: color,
//                   strokeOpacity: 0.95,
//                   strokeWeight: 5,
//                 });

//                 newEntries.push({
//                   polygon: drawnPolygon,
//                   driverId,
//                   driverName,
//                   color,
//                   phonenumber,
//                   polyline,
//                   markers,
//                   ordersInRoute: sortedRoute,
//                 });
//               }
//             } catch (err) {
//               console.error(err);
//               alert(`Couldn't draw the route for ${driverName}.`);
//               markers.forEach((m) => m.setMap(null));
//             }
//           }

//           if (newEntries.length === 0) {
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const includedIds = new Set<string | number>();
//           newEntries.forEach((e) =>
//             e.ordersInRoute.forEach((o) => {
//               if (o.orderId != null) includedIds.add(o.orderId as any);
//             })
//           );
//           onOrdersRouted?.(Array.from(includedIds));

//           setPolygonRoutes((prev) => [...prev, ...newEntries]);

//           drawnPolygon.addListener("rightclick", () => {
//             setPolygonRoutes((routes) => {
//               const removedIds: (string | number)[] = [];
//               const remaining = routes.filter((route) => {
//                 const isThis = route.polygon === drawnPolygon;
//                 if (isThis) {
//                   route.directionsRenderers?.forEach((dr) => dr.setMap(null));
//                   route.polyline?.setMap(null);
//                   route.markers.forEach((m) => m.setMap(null));
//                   route.polygon.setMap(null);
//                   route.ordersInRoute.forEach((o) => {
//                     if (o.orderId != null) removedIds.push(o.orderId as any);
//                   });
//                 }
//                 return !isThis;
//               });
//               if (removedIds.length) onOrdersUnrouted?.(removedIds);
//               return remaining;
//             });
//           });
//         }
//       );
//     }

//     return () => {
//       try {
//         if (overlayListenerRef.current) {
//           google.maps.event.removeListener(overlayListenerRef.current);
//           overlayListenerRef.current = null;
//         }
//       } catch {}
//       // do not clear dmRef here; we keep it around
//     };
//   }, [map, onOrdersRouted, onOrdersUnrouted]);

//   useEffect(() => {
//     if (dmRef.current) {
//       dmRef.current.setMap(map);
//       setDrawingManager(dmRef.current);
//       setTimeout(() => google.maps.event.trigger(map, "resize"), 100);
//     }
//   }, [map]);

//   const clearAllPolygons = () => {
//     const allIds: (string | number)[] = [];
//     polygonRoutes.forEach(({ polygon, directionsRenderers, polyline, markers, ordersInRoute }) => {
//       polygon.setMap(null);
//       directionsRenderers?.forEach((dr) => dr.setMap(null));
//       polyline?.setMap(null);
//       markers.forEach((m) => m.setMap(null));
//       ordersInRoute.forEach((o) => {
//         if (o.orderId != null) allIds.push(o.orderId as any);
//       });
//     });
//     setPolygonRoutes([]);
//     if (allIds.length) onOrdersUnrouted?.(allIds);
//     onClearRouted?.();
//   };

//   return (
//     <>
//       {drawingManager && (
//         <BigDrawingControls
//           map={map}
//           drawingManager={drawingManager}
//           size={60}
//           position={google.maps.ControlPosition.TOP_CENTER}
//         />
//       )}

// <Button
// icon="pi pi-trash"
// //  icon="pi pi-eraser"              // clearer meaning than trash
//   rounded
//   severity="danger"
//   tooltip="Clear All Routes"
//   tooltipOptions={{ position: "left" }}
//   onClick={clearAllPolygons}
//   style={{
//     position: "absolute",
//     top: 10,
//     right: 10,
//     zIndex: 3,
//     marginRight: 60,
//   }}
// />
//       <ExportRoutesExcel
//         routes={polygonRoutes.map((r) => ({
//           driverName: r.driverName,
//           phonenumber: r.phonenumber,
//           ordersInRoute: r.ordersInRoute.map((o) => ({
//             orderId: (o as any).orderId,
//             sequence: (o as any).sequence as number | undefined,
//           })),
//         }))}
//         fileName={`Driver_Route_${new Date().toISOString().slice(0, 10)}.xlsx`}
//         style={{
//           position: "absolute",
//           top: 10,
//           right: 200,
//           zIndex: 3,
//         }}
//       />
//     </>
//   );
// }



// import React, { useEffect, useRef, useState } from "react";
// import type { OrderLocation } from "./GoogleMapComponent";

// import {
//   getOptimizedRoutesForDrivers,
//   OrderLocationWithSeq,
//   OptimizedDriverRoute,
// } from "./getOptimizedRoute";

// import {
//   seqVal,
//   clusterByDistance,
//   buildMarkerDefsContiguous,
//   drawChainedDirectionsAsPolyline,
//   routeOnce,
//   MarkerDef,
//   DEFAULT_CLUSTER_TOLERANCE_M,
// } from "./MapRouteUtils";

// import BigDrawingControls from "./BigDrawingControls";
// import { Button } from "primereact/button";
// import type { RouteForExport } from "./ExportRoutesExcel";
// import { createRoot, type Root } from "react-dom/client"; // NEW
// import { Tag } from "primereact/tag";                      // NEW

// const DRIVER_COLORS = ["#e11d48"]; // fallback if backend doesn't send a color

// function makeDepotIcon(kind: "start" | "end", color: string): google.maps.Symbol {
//   return {
//     path:
//       kind === "start"
//         ? google.maps.SymbolPath.BACKWARD_CLOSED_ARROW
//         : google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
//     fillColor: color,
//     fillOpacity: 1,
//     strokeColor: "#333",
//     strokeWeight: 1,
//     scale: 6,
//   };
// }

// type PolygonRoute = {
//   polygon: google.maps.Polygon;
//   driverId: number;
//   driverName: string;
//   color: string;
//   phonenumber?: string;
//   directionsRenderers?: google.maps.DirectionsRenderer[];
//   polyline?: google.maps.Polyline;
//   markers: google.maps.Marker[];
//   ordersInRoute: OrderLocationWithSeq[];
// };

// interface PolygonManagerProps {
//   map: google.maps.Map;
//   orders: OrderLocation[];
//   onOrdersRouted?: (orderIds: (string | number)[]) => void;
//   onOrdersUnrouted?: (orderIds: (string | number)[]) => void;
//   onClearRouted?: () => void;
//   onRoutesForExportChange?: (routes: RouteForExport[]) => void; // NEW
//   totalOrderCount: number; 
// }

// function toExport(routes: PolygonRoute[]): RouteForExport[] {
//   return routes.map((r) => ({
//     driverName: r.driverName,
//     phonenumber: r.phonenumber,
//     ordersInRoute: r.ordersInRoute.map((o) => ({
//       orderId: (o as any).orderId,
//       sequence: (o as any).sequence as number | undefined,
//     })),
//   }));
// }

// export default function PolygonManager({
//   map,
//   orders,
//   onOrdersRouted,
//   onOrdersUnrouted,
//   onClearRouted,
//   onRoutesForExportChange, // NEW
//   totalOrderCount,
// }: PolygonManagerProps) {
//   const dmRef = useRef<google.maps.drawing.DrawingManager | null>(null);
//   const [drawingManager, setDrawingManager] =
//     useState<google.maps.drawing.DrawingManager | null>(null);

//   const overlayListenerRef = useRef<google.maps.MapsEventListener | null>(null);
//   //--------------- GPS 8/8 ----------------
// const gpsHostRef = useRef<HTMLDivElement | null>(null);
// const gpsRootRef = useRef<Root | null>(null);

// useEffect(() => {
//   if (!map) return;
//   map.setOptions({
//     fullscreenControl: true,
//     fullscreenControlOptions: {
//       position: google.maps.ControlPosition.TOP_RIGHT,
//     },
//   });
// }, [map]);

// useEffect(() => {
//   if (!map) return;

//   const GPS_TOP_PX = 8;
//   const GPS_RIGHT_OFFSET_PX = 60; 

//   const host = document.createElement("div");
//   Object.assign(host.style, {
//     position: "absolute",
//     top: `${GPS_TOP_PX}px`,
//     right: `${GPS_RIGHT_OFFSET_PX}px`,
//     zIndex: "5",
//     display: "flex",
//     alignItems: "center",
//     pointerEvents: "auto",
//   } as CSSStyleDeclaration);

//   const mapDiv = map.getDiv() as HTMLElement;
//   if (getComputedStyle(mapDiv).position === "static") {
//     mapDiv.style.position = "relative";
//   }
//   mapDiv.appendChild(host);

//   gpsHostRef.current = host;
//   gpsRootRef.current = createRoot(host);

//   return () => {
//     gpsRootRef.current?.unmount();
//     gpsRootRef.current = null;
//     host.remove();
//     gpsHostRef.current = null;
//   };
// }, [map]);

// function renderGpsPill(visible: number, total: number) {
//   if (!gpsRootRef.current) return;
//   gpsRootRef.current.render(
//     <Tag
//       icon="pi pi-check"
//       value={`GPS: ${visible}/${total}`}
//       style={{
//         padding: "0.6rem 0.9rem",
//         fontSize: "0.95rem",
//         backgroundColor: "#f0f5f3",
//         color: "#166534",
//         border: "1px solid #4ade80",
//         borderRadius: "20px",
//         whiteSpace: "nowrap",
//       }}
//     />
//   );
// }

// // Update when counts change
// useEffect(() => {
//   renderGpsPill(orders.length, totalOrderCount);
// }, [orders.length, totalOrderCount]);
// //---------------  end GPS 8/8 ----------------

//   const ordersRef = useRef<OrderLocation[]>(orders);
//   useEffect(() => {
//     ordersRef.current = orders;
//   }, [orders]);

//   const [polygonRoutes, setPolygonRoutes] = useState<PolygonRoute[]>([]);
//   const polygonRoutesRef = useRef<PolygonRoute[]>([]);
//   useEffect(() => {
//     polygonRoutesRef.current = polygonRoutes;
//   }, [polygonRoutes]);

//   useEffect(() => {
//     const STORE_LOCATIONS = [
//       { lat: 12.9593743, lng: 77.5168123 },
//       { lat: 12.437657, lng: 76.3427597 },
//       { lat: 12.2724, lng: 76.6711 },
//     ];
//     const storeMarkers: google.maps.Marker[] = [];

//     function storeIcon(): google.maps.Icon {
//       return {
//         url:
//           "data:image/svg+xml;utf-8," +
//           encodeURIComponent(`
//             <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//               <circle cx="12" cy="12" r="11" fill="#FFA726" stroke="#333" stroke-width="1.5"/>
//               <path d="M7 9h10l-1.5 5h-7z" fill="#fff" stroke="#333" stroke-width="1.5"/>
//               <circle cx="10" cy="16" r="1" fill="#333"/>
//               <circle cx="14" cy="16" r="1" fill="#333"/>
//             </svg>
//           `),
//         scaledSize: new google.maps.Size(36, 36),
//         anchor: new google.maps.Point(18, 33),
//       };
//     }

//     STORE_LOCATIONS.forEach((store) => {
//       storeMarkers.push(
//         new google.maps.Marker({
//           map,
//           position: store,
//           icon: storeIcon(),
//           zIndex: 2000,
//         })
//       );
//     });

//     return () => {
//       storeMarkers.forEach((m) => m.setMap(null));
//     };
//   }, [map]);

//   // drawing manager + overlay handler
//   useEffect(() => {
//     if (!google?.maps?.drawing || !google?.maps?.geometry?.poly) {
//       console.error("Google Maps libraries missing. Load with `libraries=drawing,geometry`.");
//       return;
//     }

//     if (!dmRef.current) {
//       dmRef.current = new google.maps.drawing.DrawingManager({
//         drawingControl: false,
//         drawingMode: null,
//         polygonOptions: {
//           fillColor: "#ff4d4f",
//           fillOpacity: 0.2,
//           strokeWeight: 2,
//           clickable: true,
//           editable: true,
//           zIndex: 1,
//         },
//       });
//     }
//     dmRef.current.setMap(map);
//     setDrawingManager(dmRef.current);

//     if (!overlayListenerRef.current) {
//       overlayListenerRef.current = google.maps.event.addListener(
//         dmRef.current,
//         "overlaycomplete",
//         async (event: google.maps.drawing.OverlayCompleteEvent) => {
//           const drawnPolygon = event.overlay as google.maps.Polygon;
//           dmRef.current!.setOptions({ drawingMode: null });

//           // avoid re-routing already assigned orders
//           const already = new Set<string | number>();
//           polygonRoutesRef.current.forEach((route) =>
//             route.ordersInRoute.forEach((o) => {
//               const id = (o.orderId as string | number) ?? `${o.lat},${o.lng}`;
//               already.add(id);
//             })
//           );

//           // candidates: inside polygon and not already assigned
//           const inside = ordersRef.current.filter((order: any) => {
//             const isInside = google.maps.geometry.poly.containsLocation(
//               new google.maps.LatLng(order.lat, order.lng),
//               drawnPolygon
//             );
//             const id = (order.orderId as string | number) ?? `${order.lat},${order.lng}`;
//             return isInside && !already.has(id);
//           });

//           if (inside.length < 2) {
//             alert("Select at least 2 delivery points.");
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const driverRoutes: OptimizedDriverRoute[] | null =
//             await getOptimizedRoutesForDrivers(inside);

//           if (!driverRoutes || driverRoutes.length === 0) {
//             alert("No valid route.");
//             drawnPolygon.setMap(null);
//             return;
//           }

//           const newEntries: PolygonRoute[] = [];

//           for (let i = 0; i < driverRoutes.length; i++) {
//             const { driverId, driverName, stops, start, end, phonenumber } = driverRoutes[i];
//             if (!stops || stops.length < 2) {
//               console.warn(`Driver ${driverName} has no/insufficient stops; skipping.`);
//               continue;
//             }

//             const color = driverRoutes[i].color || DRIVER_COLORS[i % DRIVER_COLORS.length];
//             const sortedRoute = [...stops].sort((a, b) => seqVal(a) - seqVal(b));

//             const depotStart = start ?? { lat: sortedRoute[0].lat, lng: sortedRoute[0].lng };
//             const depotEnd =
//               end ?? { lat: sortedRoute[sortedRoute.length - 1].lat, lng: sortedRoute[sortedRoute.length - 1].lng };

//             const clusters = clusterByDistance(sortedRoute, DEFAULT_CLUSTER_TOLERANCE_M);
//             const markerDefs: MarkerDef[] = buildMarkerDefsContiguous(clusters);

//             function makeStopIcon(color: string): google.maps.Icon {
//               const svg = `
//                 <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
//                   <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
//                         fill="${color}" stroke="#333" stroke-width="1.2"/>
//                   <circle cx="12" cy="9.8" r="3.4" fill="${color}" />
//                 </svg>`;
//               return {
//                 url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg),
//                 scaledSize: new google.maps.Size(36, 36),
//                 anchor: new google.maps.Point(18, 34),
//                 labelOrigin: new google.maps.Point(12, 11),
//               };
//             }

//             const markers: google.maps.Marker[] = markerDefs.map((g) => {
//               return new google.maps.Marker({
//                 position: g.pos,
//                 icon: makeStopIcon(color),
//                 label: { text: g.label, color: "white", fontWeight: "bold" },
//                 title: `${driverName} • ${g.title}`,
//                 zIndex: 100,
//                 map,
//               });
//             });

//             const startMarker = new google.maps.Marker({
//               position: depotStart,
//               icon: makeDepotIcon("start", color),
//               label: { text: "S", color: "white", fontWeight: "bold" },
//               title: `${driverName} • Start${phonenumber ? " • " + phonenumber : ""}`,
//               zIndex: 1000,
//               map,
//             });

//             const endMarker = new google.maps.Marker({
//               position: depotEnd,
//               icon: makeDepotIcon("end", color),
//               label: { text: "E", color: "white", fontWeight: "bold" },
//               title: `${driverName} • End${phonenumber ? " • " + phonenumber : ""}`,
//               zIndex: 1000,
//               map,
//             });

//             markers.push(startMarker, endMarker);

//             try {
//               const stopCoords = sortedRoute.map((s) => ({ lat: s.lat, lng: s.lng }));
//               const origin = depotStart;
//               const destination = depotEnd;

//               const same = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
//                 Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

//               const prunedStops = stopCoords.filter((c, idx, arr) => {
//                 if (idx === 0 && same(c, origin)) return false;
//                 if (idx === arr.length - 1 && same(c, destination)) return false;
//                 return true;
//               });

//               const totalPoints = prunedStops.length + 2;

//               if (totalPoints <= 25) {
//                 const waypoints = prunedStops.map((c) => ({
//                   location: new google.maps.LatLng(c.lat, c.lng),
//                   stopover: true,
//                 }));

//                 const directionsRenderer = new google.maps.DirectionsRenderer({
//                   suppressMarkers: true,
//                   preserveViewport: true,
//                   map,
//                   polylineOptions: {
//                     strokeColor: color,
//                     strokeOpacity: 0.95,
//                     strokeWeight: 5,
//                   },
//                 });

//                 const ds = new google.maps.DirectionsService();
//                 const result = await routeOnce(ds, {
//                   origin: new google.maps.LatLng(origin.lat, origin.lng),
//                   destination: new google.maps.LatLng(destination.lat, destination.lng),
//                   waypoints,
//                   optimizeWaypoints: false,
//                   travelMode: google.maps.TravelMode.DRIVING,
//                 });

//                 directionsRenderer.setDirections(result);

//                 newEntries.push({
//                   polygon: drawnPolygon,
//                   driverId,
//                   driverName,
//                   color,
//                   phonenumber,
//                   directionsRenderers: [directionsRenderer],
//                   markers,
//                   ordersInRoute: sortedRoute,
//                 });
//               } else {
//                 const fullPath = [origin, ...prunedStops, destination];
//                 const polyline = await drawChainedDirectionsAsPolyline(map, fullPath);
//                 polyline.setOptions({
//                   strokeColor: color,
//                   strokeOpacity: 0.95,
//                   strokeWeight: 5,
//                 });

//                 newEntries.push({
//                   polygon: drawnPolygon,
//                   driverId,
//                   driverName,
//                   color,
//                   phonenumber,
//                   polyline,
//                   markers,
//                   ordersInRoute: sortedRoute,
//                 });
//               }
//             } catch (err) {
//               console.error(err);
//               alert(`Couldn't draw the route for ${driverName}.`);
//               markers.forEach((m) => m.setMap(null));
//             }
//           }

//           if (newEntries.length === 0) {
//             drawnPolygon.setMap(null);
//             return;
//           }

//           // notify routed IDs
//           const includedIds = new Set<string | number>();
//           newEntries.forEach((e) =>
//             e.ordersInRoute.forEach((o) => {
//               if (o.orderId != null) includedIds.add(o.orderId as any);
//             })
//           );
//           onOrdersRouted?.(Array.from(includedIds));

//           // update state + export payload
//           const next = [...polygonRoutesRef.current, ...newEntries];
//           setPolygonRoutes(next);
//           polygonRoutesRef.current = next;
//           onRoutesForExportChange?.(toExport(next));

//           // right-click to remove a polygon route
//           drawnPolygon.addListener("rightclick", () => {
//             const routesNow = polygonRoutesRef.current;
//             const removedIds: (string | number)[] = [];
//             const remaining = routesNow.filter((route) => {
//               const isThis = route.polygon === drawnPolygon;
//               if (isThis) {
//                 route.directionsRenderers?.forEach((dr) => dr.setMap(null));
//                 route.polyline?.setMap(null);
//                 route.markers.forEach((m) => m.setMap(null));
//                 route.polygon.setMap(null);
//                 route.ordersInRoute.forEach((o) => {
//                   if (o.orderId != null) removedIds.push(o.orderId as any);
//                 });
//               }
//               return !isThis;
//             });
//             if (removedIds.length) onOrdersUnrouted?.(removedIds);
//             setPolygonRoutes(remaining);
//             polygonRoutesRef.current = remaining;
//             onRoutesForExportChange?.(toExport(remaining));
//           });
//         }
//       );
//     }

//     return () => {
//       try {
//         if (overlayListenerRef.current) {
//           google.maps.event.removeListener(overlayListenerRef.current);
//           overlayListenerRef.current = null;
//         }
//       } catch {}
//     };
//   }, [map, onOrdersRouted, onOrdersUnrouted, onRoutesForExportChange]);

//   useEffect(() => {
//     if (dmRef.current) {
//       dmRef.current.setMap(map);
//       setDrawingManager(dmRef.current);
//       setTimeout(() => google.maps.event.trigger(map, "resize"), 100);
//     }
//   }, [map]);

//   const clearAllPolygons = () => {
//     const current = polygonRoutesRef.current;
//     const allIds: (string | number)[] = [];
//     current.forEach(({ polygon, directionsRenderers, polyline, markers, ordersInRoute }) => {
//       polygon.setMap(null);
//       directionsRenderers?.forEach((dr) => dr.setMap(null));
//       polyline?.setMap(null);
//       markers.forEach((m) => m.setMap(null));
//       ordersInRoute.forEach((o) => {
//         if (o.orderId != null) allIds.push(o.orderId as any);
//       });
//     });
//     setPolygonRoutes([]);
//     polygonRoutesRef.current = [];
//     if (allIds.length) onOrdersUnrouted?.(allIds);
//     onClearRouted?.();
//     onRoutesForExportChange?.([]); // notify parent: nothing to export
//   };

//   return (
//     <>
//       {drawingManager && (
//   <BigDrawingControls
//   map={map}
//   drawingManager={drawingManager}
//   size={60}
//   position={google.maps.ControlPosition.TOP_CENTER}   
//   onClearAll={clearAllPolygons}
// />
// )}

//     </>
//   );
// }



import React, {
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
  type Ref,
} from "react";
import { useCallback } from "react";
//import type { OrderLocation } from "./GoogleMapComponent";
import type { OrderLocation } from "./InfoPopup";

import {
  getOptimizedRoutesForDrivers,
  OrderLocationWithSeq,
  OptimizedDriverRoute,
} from "./getOptimizedRoute";
import {
  seqVal,
  clusterByDistance,
  buildMarkerDefsContiguous,
  drawChainedDirectionsAsPolyline,
  routeOnce,
  MarkerDef,
  DEFAULT_CLUSTER_TOLERANCE_M,
} from "./MapRouteUtils";
import BigDrawingControls from "./BigDrawingControls";
import type { RouteForExport } from "./ExportRoutesExcel";
import { createRoot, type Root } from "react-dom/client";
import { Tag } from "primereact/tag";

const DRIVER_COLORS = ["#e11d48"];

export type PolygonManagerHandle = {
  /** Reverse the sequence & redraw the path for a given driver */
  reverseDriverRoute: (driverId: number) => Promise<void>;
};

type PolygonRoute = {
  polygon: google.maps.Polygon;
  driverId: number;
  driverName: string;
  color: string;
  phonenumber?: string;
  /** What we drew the first time; kept so we can rebuild/redraw */
  start: google.maps.LatLngLiteral;
  end: google.maps.LatLngLiteral;
  directionsRenderers?: google.maps.DirectionsRenderer[];
  polyline?: google.maps.Polyline;
  markers: google.maps.Marker[]; // includes start/end + stop markers
  ordersInRoute: OrderLocationWithSeq[]; // must include lat,lng, orderId, sequence
  totalDistanceKm?: number; // from optimization response
  totalTaxableAmount?: number;
};

interface PolygonManagerProps {
  map: google.maps.Map;
  orders: OrderLocation[];
  onOrdersRouted?: (orderIds: (string | number)[]) => void;
  onOrdersUnrouted?: (orderIds: (string | number)[]) => void;
  onClearRouted?: () => void;
  onRoutesForExportChange?: (routes: RouteForExport[]) => void;
  onOptimizedDriversChange?: (
    drivers: { driverId: number; driverName: string; orderCount: number;totalDistanceKm: number;totalTaxableAmount: number;  }[]
  ) => void;
  totalOrderCount: number;
}

function toExport(routes: PolygonRoute[]): RouteForExport[] {
  return routes.map((r) => ({
    driverName: r.driverName,
    phonenumber: r.phonenumber,
    ordersInRoute: r.ordersInRoute
      .slice()
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
      .map((o) => ({
        orderId: (o as any).orderId,
        sequence: (o as any).sequence as number | undefined,
      })),
  }));
}

function renumber<T extends { sequence?: number }>(list: T[]): T[] {
  return list.map((o, i) => ({ ...o, sequence: i + 1 }));
}

function makeDepotIcon(kind: "start" | "end", color: string): google.maps.Symbol {
  return {
    path:
      kind === "start"
        ? google.maps.SymbolPath.BACKWARD_CLOSED_ARROW
        : google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
    fillColor: color,
    fillOpacity: 1,
    strokeColor: "#333",
    strokeWeight: 1,
    scale: 6,
  };
}

const PolygonManager = forwardRef<PolygonManagerHandle, PolygonManagerProps>(
  function PolygonManager(
    {
      map,
      orders,
      onOrdersRouted,
      onOrdersUnrouted,
      onClearRouted,
      onRoutesForExportChange,
      onOptimizedDriversChange,
      totalOrderCount,
    },
    ref: Ref<PolygonManagerHandle>
  ) {
    const dmRef = useRef<google.maps.drawing.DrawingManager | null>(null);
    const [drawingManager, setDrawingManager] =
      useState<google.maps.drawing.DrawingManager | null>(null);
    const overlayListenerRef = useRef<google.maps.MapsEventListener | null>(null);

    // ===== GPS pill (unchanged except packed) =====
    const gpsHostRef = useRef<HTMLDivElement | null>(null);
    const gpsRootRef = useRef<Root | null>(null);
    useEffect(() => {
      if (!map) return;
      map.setOptions({
        fullscreenControl: true,
        fullscreenControlOptions: { position: google.maps.ControlPosition.TOP_RIGHT },
      });
    }, [map]);

    useEffect(() => {
      if (!map) return;
      const host = document.createElement("div");
      Object.assign(host.style, {
        position: "absolute",
        top: `8px`,
        right: `60px`,
        zIndex: "5",
        display: "flex",
        alignItems: "center",
        pointerEvents: "auto",
      } as CSSStyleDeclaration);
      const mapDiv = map.getDiv() as HTMLElement;
      if (getComputedStyle(mapDiv).position === "static") mapDiv.style.position = "relative";
      mapDiv.appendChild(host);
      gpsHostRef.current = host;
      gpsRootRef.current = createRoot(host);
      return () => {
        gpsRootRef.current?.unmount();
        gpsRootRef.current = null;
        host.remove();
        gpsHostRef.current = null;
      };
    }, [map]);

    function renderGpsPill(visible: number, total: number) {
      if (!gpsRootRef.current) return;
      gpsRootRef.current.render(
        <Tag
          icon="pi pi-check"
          value={`GPS: ${visible}/${total}`}
          style={{
            padding: "0.6rem 0.9rem",
            fontSize: "0.95rem",
            backgroundColor: "#f0f5f3",
            color: "#166534",
            border: "1px solid #4ade80",
            borderRadius: "20px",
            whiteSpace: "nowrap",
          }}
        />
      );
    }
    useEffect(() => {
      renderGpsPill(orders.length, totalOrderCount);
    }, [orders.length, totalOrderCount]);

    // ===== Core routing state =====
    const ordersRef = useRef<OrderLocation[]>(orders);
    useEffect(() => void (ordersRef.current = orders), [orders]);

    const [polygonRoutes, setPolygonRoutes] = useState<PolygonRoute[]>([]);
    const polygonRoutesRef = useRef<PolygonRoute[]>([]);
    useEffect(() => void (polygonRoutesRef.current = polygonRoutes), [polygonRoutes]);

    const publishDrivers = useCallback(() => {
  onOptimizedDriversChange?.(
    polygonRoutesRef.current.map((r) => ({
      driverId: r.driverId,
      driverName: r.driverName,
      orderCount: r.ordersInRoute.length,
      totalDistanceKm: r.totalDistanceKm ?? 0, // ensure number
     totalTaxableAmount: r.totalTaxableAmount ?? 0,
    }))
  );
}, [onOptimizedDriversChange]);

    // Store some store markers (unchanged)
    useEffect(() => {
      const STORE_LOCATIONS = [
        { lat: 12.9593743, lng: 77.5168123 },
        { lat: 12.437657, lng: 76.3427597 },
        { lat: 12.2724, lng: 76.6711 },
      ];
      const storeMarkers: google.maps.Marker[] = [];
      function storeIcon(): google.maps.Icon {
        return {
          url:
            "data:image/svg+xml;utf-8," +
            encodeURIComponent(`
              <svg width="36" height="36" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="11" fill="#FFA726" stroke="#333" stroke-width="1.5"/>
                <path d="M7 9h10l-1.5 5h-7z" fill="#fff" stroke="#333" stroke-width="1.5"/>
                <circle cx="10" cy="16" r="1" fill="#333"/>
                <circle cx="14" cy="16" r="1" fill="#333"/>
              </svg>
            `),
          scaledSize: new google.maps.Size(36, 36),
          anchor: new google.maps.Point(18, 33),
        };
      }
      STORE_LOCATIONS.forEach((store) =>
        storeMarkers.push(new google.maps.Marker({ map, position: store, icon: storeIcon(), zIndex: 2000 }))
      );
      return () => storeMarkers.forEach((m) => m.setMap(null));
    }, [map]);

    // Drawing & overlay
    useEffect(() => {
      if (!google?.maps?.drawing || !google?.maps?.geometry?.poly) {
        console.error("Google Maps libraries missing. Load with `libraries=drawing,geometry`.");
        return;
      }
      if (!dmRef.current) {
        dmRef.current = new google.maps.drawing.DrawingManager({
          drawingControl: false,
          drawingMode: null,
          polygonOptions: {
            fillColor: "#ff4d4f",
            fillOpacity: 0.2,
            strokeWeight: 2,
            clickable: true,
            editable: true,
            zIndex: 1,
          },
        });
      }
      dmRef.current.setMap(map);
      setDrawingManager(dmRef.current);

      if (!overlayListenerRef.current) {
        overlayListenerRef.current = google.maps.event.addListener(
          dmRef.current,
          "overlaycomplete",
          async (event: google.maps.drawing.OverlayCompleteEvent) => {
            const drawnPolygon = event.overlay as google.maps.Polygon;
            dmRef.current!.setOptions({ drawingMode: null });

            // Exclude already routed orders
            const already = new Set<string | number>();
            polygonRoutesRef.current.forEach((route) =>
              route.ordersInRoute.forEach((o) => {
                const id = (o.orderId as string | number) ?? `${o.lat},${o.lng}`;
                already.add(id);
              })
            );

            // Inside selection
            const inside = ordersRef.current.filter((order: any) => {
              const isInside = google.maps.geometry.poly.containsLocation(
                new google.maps.LatLng(order.lat, order.lng),
                drawnPolygon
              );
              const id = (order.orderId as string | number) ?? `${order.lat},${order.lng}`;
              return isInside && !already.has(id);
            });
            if (inside.length < 2) {
              alert("Select at least 2 delivery points.");
              drawnPolygon.setMap(null);
              return;
            }

            const driverRoutes: OptimizedDriverRoute[] | null =
              await getOptimizedRoutesForDrivers(inside);
            if (!driverRoutes || driverRoutes.length === 0) {
              alert("No valid route.");
              drawnPolygon.setMap(null);
              return;
            }

            const newEntries: PolygonRoute[] = [];

            for (let i = 0; i < driverRoutes.length; i++) {
              const { driverId, driverName, stops, start, end, phonenumber } = driverRoutes[i];
              if (!stops || stops.length < 2) continue;

              const color = driverRoutes[i].color || DRIVER_COLORS[i % DRIVER_COLORS.length];
              const sortedRoute = [...stops].sort((a, b) => seqVal(a) - seqVal(b));

              const depotStart = start ?? { lat: sortedRoute[0].lat, lng: sortedRoute[0].lng };
              const depotEnd =
                end ?? { lat: sortedRoute[sortedRoute.length - 1].lat, lng: sortedRoute[sortedRoute.length - 1].lng };

              const clusters = clusterByDistance(sortedRoute, DEFAULT_CLUSTER_TOLERANCE_M);
              const markerDefs: MarkerDef[] = buildMarkerDefsContiguous(clusters);

const totalTaxableAmount = sortedRoute.reduce(
  (sum, s) => sum + Number((s as any).taxableAmount ?? 0),
  0
);

              const routeTotalKm =
  Number((driverRoutes[i] as any).totalDistanceKm ?? 0) ||
  stops.reduce((s, x) => s + Number(x.totalDistanceKm ?? 0), 0);
  // console.log(`Driver ${driverName} total distance: ${routeTotalKm.toFixed(2)} km`);
  console.log(
  `Driver ${driverName} → Orders: ${sortedRoute.length}, ` +
  `Distance: ${routeTotalKm.toFixed(2)} km, ` +
  `Total Amount: ₹$ (Taxable123=₹${totalTaxableAmount.toFixed(2)})`
);

              function makeStopIcon(color: string): google.maps.Icon {
                const svg = `
                  <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
                    <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
                          fill="${color}" stroke="#333" stroke-width="1.2"/>
                    <circle cx="12" cy="9.8" r="3.4" fill="${color}" />
                  </svg>`;
                return {
                  url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg),
                  scaledSize: new google.maps.Size(36, 36),
                  anchor: new google.maps.Point(18, 34),
                  labelOrigin: new google.maps.Point(12, 11),
                };
              }

              const markers: google.maps.Marker[] = markerDefs.map((g) => {
                return new google.maps.Marker({
                  position: g.pos,
                  icon: makeStopIcon(color),
                  label: { text: g.label, color: "white", fontWeight: "bold" },
                  title: `${driverName} • ${g.title}`,
                  zIndex: 100,
                  map,
                });
              });

              const startMarker = new google.maps.Marker({
                position: depotStart,
                icon: makeDepotIcon("start", color),
                label: { text: "S", color: "white", fontWeight: "bold" },
                title: `${driverName} • Start${phonenumber ? " • " + phonenumber : ""}`,
                zIndex: 1000,
                map,
              });

              const endMarker = new google.maps.Marker({
                position: depotEnd,
                icon: makeDepotIcon("end", color),
                label: { text: "E", color: "white", fontWeight: "bold" },
                title: `${driverName} • End${phonenumber ? " • " + phonenumber : ""}`,
                zIndex: 1000,
                map,
              });

              markers.push(startMarker, endMarker);

              try {
                const stopCoords = sortedRoute.map((s) => ({ lat: s.lat, lng: s.lng }));
                const origin = depotStart;
                const destination = depotEnd;

                const same = (a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral) =>
                  Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

                const prunedStops = stopCoords.filter((c, idx, arr) => {
                  if (idx === 0 && same(c, origin)) return false;
                  if (idx === arr.length - 1 && same(c, destination)) return false;
                  return true;
                });

                if (prunedStops.length + 2 <= 25) {
                  const waypoints = prunedStops.map((c) => ({
                    location: new google.maps.LatLng(c.lat, c.lng),
                    stopover: true,
                  }));

                  const directionsRenderer = new google.maps.DirectionsRenderer({
                    suppressMarkers: true,
                    preserveViewport: true,
                    map,
                    polylineOptions: { strokeColor: color, strokeOpacity: 0.95, strokeWeight: 5 },
                  });

                  const ds = new google.maps.DirectionsService();
                  const result = await routeOnce(ds, {
                    origin: new google.maps.LatLng(origin.lat, origin.lng),
                    destination: new google.maps.LatLng(destination.lat, destination.lng),
                    waypoints,
                    optimizeWaypoints: false,
                    travelMode: google.maps.TravelMode.DRIVING,
                  });

                  directionsRenderer.setDirections(result);

                  newEntries.push({
                    polygon: drawnPolygon,
                    driverId,
                    driverName,
                    color,
                    phonenumber,
                    start: depotStart,
                    end: depotEnd,
                    directionsRenderers: [directionsRenderer],
                    markers,
                    ordersInRoute: sortedRoute,
                    totalDistanceKm: routeTotalKm,   
                     totalTaxableAmount,  
                  });
                } else {
                  const fullPath = [origin, ...prunedStops, destination];
                  const polyline = await drawChainedDirectionsAsPolyline(map, fullPath);
                  polyline.setOptions({ strokeColor: color, strokeOpacity: 0.95, strokeWeight: 5 });

                  newEntries.push({
                    polygon: drawnPolygon,
                    driverId,
                    driverName,
                    color,
                    phonenumber,
                    start: depotStart,
                    end: depotEnd,
                    polyline,
                    markers,
                    ordersInRoute: sortedRoute,
                    totalDistanceKm: routeTotalKm,
                    totalTaxableAmount,  
                  });
                }
              } catch (err) {
                console.error(err);
                alert(`Couldn't draw the route for ${driverName}.`);
                markers.forEach((m) => m.setMap(null));
              }
            }

            if (newEntries.length === 0) {
              drawnPolygon.setMap(null);
              return;
            }

            const includedIds = new Set<string | number>();
            newEntries.forEach((e) =>
              e.ordersInRoute.forEach((o) => {
                if (o.orderId != null) includedIds.add(o.orderId as any);
              })
            );
            onOrdersRouted?.(Array.from(includedIds));

            const next = [...polygonRoutesRef.current, ...newEntries];
            setPolygonRoutes(next);
            polygonRoutesRef.current = next;
            onRoutesForExportChange?.(toExport(next));
            publishDrivers();

            // right-click to remove a polygon route
            newEntries.forEach((entry) => {
              entry.polygon.addListener("rightclick", () => {
                const routesNow = polygonRoutesRef.current;
                const removedIds: (string | number)[] = [];
                const remaining = routesNow.filter((route) => {
                  const isThis = route.polygon === entry.polygon;
                  if (isThis) {
                    route.directionsRenderers?.forEach((dr) => dr.setMap(null));
                    route.polyline?.setMap(null);
                    route.markers.forEach((m) => m.setMap(null));
                    route.polygon.setMap(null);
                    route.ordersInRoute.forEach((o) => {
                      if (o.orderId != null) removedIds.push(o.orderId as any);
                    });
                  }
                  return !isThis;
                });
                if (removedIds.length) onOrdersUnrouted?.(removedIds);
                setPolygonRoutes(remaining);
                polygonRoutesRef.current = remaining;
                onRoutesForExportChange?.(toExport(remaining));
                publishDrivers();
              });
            });
          }
        );
      }

      return () => {
        try {
          if (overlayListenerRef.current) {
            google.maps.event.removeListener(overlayListenerRef.current);
            overlayListenerRef.current = null;
          }
        } catch {}
      };
    }, [map, onOrdersRouted, onOrdersUnrouted, onRoutesForExportChange,publishDrivers]);

    useEffect(() => {
      if (dmRef.current) {
        dmRef.current.setMap(map);
        setDrawingManager(dmRef.current);
        setTimeout(() => google.maps.event.trigger(map, "resize"), 100);
      }
    }, [map]);

    const clearAllPolygons = () => {
      const current = polygonRoutesRef.current;
      const allIds: (string | number)[] = [];
      current.forEach(({ polygon, directionsRenderers, polyline, markers, ordersInRoute }) => {
        polygon.setMap(null);
        directionsRenderers?.forEach((dr) => dr.setMap(null));
        polyline?.setMap(null);
        markers.forEach((m) => m.setMap(null));
        ordersInRoute.forEach((o) => {
          if (o.orderId != null) allIds.push(o.orderId as any);
        });
      });
      setPolygonRoutes([]);
      polygonRoutesRef.current = [];
      if (allIds.length) onOrdersUnrouted?.(allIds);
      onClearRouted?.();
      onRoutesForExportChange?.([]);
      publishDrivers();
    };

    /** Helper to destroy map artifacts for a route entry */
    const teardownDrawn = (r: PolygonRoute) => {
      r.directionsRenderers?.forEach((dr) => dr.setMap(null));
      r.polyline?.setMap(null);
      r.markers.forEach((m) => m.setMap(null));
      r.directionsRenderers = undefined;
      r.polyline = undefined;
      r.markers = [];
    };

    /** Redraw a route after changing its `ordersInRoute`, `start`, `end` */
    const redrawRoute = async (r: PolygonRoute) => {
      const color = r.color;
      const sortedRoute = r.ordersInRoute.slice().sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));

      const clusters = clusterByDistance(sortedRoute, DEFAULT_CLUSTER_TOLERANCE_M);
      const markerDefs: MarkerDef[] = buildMarkerDefsContiguous(clusters);

      function makeStopIcon(color: string): google.maps.Icon {
        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
            <path d="M12 2c-3.866 0-7 3.134-7 7 0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7z"
                  fill="${color}" stroke="#333" stroke-width="1.2"/>
            <circle cx="12" cy="9.8" r="3.4" fill="${color}" />
          </svg>`;
        return {
          url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg),
          scaledSize: new google.maps.Size(36, 36),
          anchor: new google.maps.Point(18, 34),
          labelOrigin: new google.maps.Point(12, 11),
        };
      }

      // stop markers
      r.markers = markerDefs.map((g) => {
        return new google.maps.Marker({
          position: g.pos,
          icon: makeStopIcon(color),
          label: { text: g.label, color: "white", fontWeight: "bold" },
          title: `${r.driverName} • ${g.title}`,
          zIndex: 100,
          map,
        });
      });

      // depot markers
      const startMarker = new google.maps.Marker({
        position: r.start,
        icon: makeDepotIcon("start", color),
        label: { text: "S", color: "white", fontWeight: "bold" },
        title: `${r.driverName} • Start${r.phonenumber ? " • " + r.phonenumber : ""}`,
        zIndex: 1000,
        map,
      });
      const endMarker = new google.maps.Marker({
        position: r.end,
        icon: makeDepotIcon("end", color),
        label: { text: "E", color: "white", fontWeight: "bold" },
        title: `${r.driverName} • End${r.phonenumber ? " • " + r.phonenumber : ""}`,
        zIndex: 1000,
        map,
      });
      r.markers.push(startMarker, endMarker);

      // path
      const stopCoords = sortedRoute.map((s) => ({ lat: s.lat, lng: s.lng }));
      const origin = r.start;
      const destination = r.end;

      const same = (a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral) =>
        Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

      const prunedStops = stopCoords.filter((c, idx, arr) => {
        if (idx === 0 && same(c, origin)) return false;
        if (idx === arr.length - 1 && same(c, destination)) return false;
        return true;
      });

      if (prunedStops.length + 2 <= 25) {
        const waypoints = prunedStops.map((c) => ({
          location: new google.maps.LatLng(c.lat, c.lng),
          stopover: true,
        }));
        const directionsRenderer = new google.maps.DirectionsRenderer({
          suppressMarkers: true,
          preserveViewport: true,
          map,
          polylineOptions: { strokeColor: color, strokeOpacity: 0.95, strokeWeight: 5 },
        });
        const ds = new google.maps.DirectionsService();
        const result = await routeOnce(ds, {
          origin: new google.maps.LatLng(origin.lat, origin.lng),
          destination: new google.maps.LatLng(destination.lat, destination.lng),
          waypoints,
          optimizeWaypoints: false,
          travelMode: google.maps.TravelMode.DRIVING,
        });
        directionsRenderer.setDirections(result);
        r.directionsRenderers = [directionsRenderer];
      } else {
        const fullPath = [origin, ...prunedStops, destination];
        const polyline = await drawChainedDirectionsAsPolyline(map, fullPath);
        polyline.setOptions({ strokeColor: color, strokeOpacity: 0.95, strokeWeight: 5 });
        r.polyline = polyline;
      }
    };

    useImperativeHandle(ref, () => ({
      reverseDriverRoute: async (driverId: number) => {
        const r = polygonRoutesRef.current.find((x) => x.driverId === driverId);
        if (!r) return;

        // 1) reverse the ordered stops and renumber
        const reversed = r.ordersInRoute
          .slice()
          .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
          .reverse();
        r.ordersInRoute = renumber(reversed);

        // 2) swap depots
        const oldStart = r.start;
        r.start = r.end;
        r.end = oldStart;

        // 3) teardown & redraw
        teardownDrawn(r);
        await redrawRoute(r);

        // 4) publish & refresh state for parent
        onRoutesForExportChange?.(toExport(polygonRoutesRef.current));
        publishDrivers();

        // (Optional) force React update to reflect any panel state
        setPolygonRoutes([...polygonRoutesRef.current]);
      },
    }));

    return (
      <>
        {drawingManager && (
          <BigDrawingControls
            map={map}
            drawingManager={drawingManager}
            size={60}
            position={google.maps.ControlPosition.TOP_CENTER}
            onClearAll={clearAllPolygons}
          />
        )}
      </>
    );
  }
);

export default PolygonManager;
