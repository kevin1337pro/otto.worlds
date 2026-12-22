export type RoomId = 'living' | 'dining' | 'bedroom' | 'slow-coffee';
export interface ProductVariant { id: string; name: string; color: string; priceDelta: number; }
export interface Product {
 id: string; name: string; subtitle: string; category: string; room: RoomId;
 price: number; image: string; gallery: string[]; description: string;
 dimensions: string; material: string; delivery: string; variants: ProductVariant[];
 badge?: string;
}
export interface Room { id: RoomId; name: string; label: string; description: string; image: string; mood: string; }
export interface CartLine { productId: string; variantId: string; quantity: number; }
export interface CheckoutResult { id: string; createdAt: string; total: number; mode: 'demo'; }
export interface CommerceAdapter {
 readonly mode: 'demo' | 'live';
 getProducts(): Promise<Product[]>;
 checkout(lines: CartLine[]): Promise<CheckoutResult>;
}
export interface ShowroomController {
 setRoom(room: RoomId): void;
 setView(view: 'walk' | 'orbit'): void;
 reset(): void;
 goToDealerEntrance(): void;
 faceDoor(destination?: 'coffee' | 'dealership'): void;
 focusProduct(productId: string): void;
 move(direction: 'forward' | 'backward' | 'left' | 'right'): void;
 dispose(): void;
}
