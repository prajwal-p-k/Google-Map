
export type LatLng = { lat: number; lng: number };

export interface OrderLocationDto {
  lat: number;
  lng: number;
  orderId?: string;
  customerName?: string;
  amount?: number;
  sequence: number;
  color?: string;  
  phonenumber?: string;
  taxableAmount?: number;
}


export interface DriverForOptimizeDto {
  driverId: number;
  desiriUserId: number;
  name: string;
  phonenumber: string;
  start: LatLng;
  end: LatLng;
  color?: string;
  
}

export interface OptimizeRouteRequestDto {
  drivers: DriverForOptimizeDto[];
  locations: OrderLocationDto[];
}
