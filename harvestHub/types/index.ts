export type UserRole = "buyer" | "farmer" | "rider";
export type VerificationStatus = "pending" | "verified" | "rejected";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED";

export interface User {
  id: string;
  username: string;
  email?: string;
  phone: string;
  fullName: string;
  role: UserRole;
  avatar?: string;
  createdAt: Date;
}

export interface Farmer extends User {
  role: "farmer";
  farmName: string;
  location: string;
  region: GhanaRegion;
  verificationStatus: VerificationStatus;
  idDocument?: string;
  farmPhotos?: string[];
  bio?: string;
  rating: number;
  totalSales: number;
}

export type VehicleType = "bicycle" | "motorcycle" | "car" | "van" | "truck";
export type RiderAvailability = "online" | "offline" | "busy";
export type DeliveryStatus =
  | "PENDING"
  | "ACCEPTED"
  | "PICKING_UP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

export type RiderAssignmentStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export interface Rider extends User {
  role: "rider";

  location: string;
  region: GhanaRegion;
  city: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
    lastUpdated: Date;
  };

  vehicleType: VehicleType;
  vehiclePlateNumber?: string;
  vehicleImage?: string;

  idType: "ghana_card" | "passport" | "voters_id" | "drivers_license";
  idNumber: string;
  idDocument?: string;
  driversLicenseNumber?: string;
  driversLicenseImage?: string;

  verificationStatus: VerificationStatus;
  verifiedAt?: Date;
  rejectionReason?: string;

  availability: RiderAvailability;
  isAvailable: boolean;

  rating: number;
  totalDeliveries: number;
  totalEarnings: number;
  completionRate: number;
  averageDeliveryTime: number;
}

export interface Buyer extends User {
  role: "buyer";
  deliveryAddresses: Address[];
}

export interface Address {
  id: string;
  label: string;
  fullAddress: string;
  region: GhanaRegion;
  city: string;
  isDefault: boolean;
}

export interface Product {
  id: string;
  farmerId: string;
  farmer?: Farmer;
  name: string;
  description: string;
  category: ProductCategory;
  subCategory?: string;
  price: number;
  unit: ProductUnit;
  quantity: number;
  images: string[];
  isAvailable: boolean;
  harvestDate?: Date;
  createdAt: Date;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CartItemData {
  id: string;
  name: string;
  price: number;
  unit: ProductUnit | string;
  image: string;
  farmerId: string;
  farmerName: string;
  quantity: number;
}

export interface Order {
  id: string;
  buyerId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryAddress: Address;
  paymentReference?: string;
  paidAt?: Date;
  createdAt: Date;
}

export interface OrderItem {
  productId: string;
  product: Product;
  quantity: number;
  priceAtPurchase: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
}

export interface Delivery {
  id: string;
  orderId: string;
  order?: Order;
  orderNumber: string;

  riderId?: string;
  rider?: Rider;

  pickup: {
    farmerId: string;
    farmerName: string;
    farmName: string;
    phone: string;
    address: string;
    region: GhanaRegion;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };

  dropoff: {
    buyerId: string;
    buyerName: string;
    phone: string;
    address: string;
    region: GhanaRegion;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };

  items: {
    name: string;
    quantity: number;
    unit: ProductUnit;
  }[];

  distance: number;
  estimatedTime: number;
  actualTime?: number;
  deliveryFee: number;
  status: DeliveryStatus;

  createdAt: Date;
  acceptedAt?: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  deliveryPhoto?: string;
  deliveryNote?: string;
  buyerSignature?: string;
  riderRating?: number;
  riderReview?: string;
}

export interface RiderOrderItem {
  id: string;
  productId: string;
  quantity: number;
  priceAtPurchase: number;
  product: {
    id: string;
    name: string;
    images: string[];
    unit: string;
    price: number;
    farmerProfile?: {
      id: string;
      farmName: string;
      location: string;
      region: GhanaRegion;
      user: {
        fullName: string;
        phone: string;
      };
    };
  };
}

export interface RiderOrderDelivery {
  id: string;
  status: DeliveryStatus;
  riderId?: string;
  riderType: "IN_APP" | "EXTERNAL";
  assignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
}

export interface RiderOrder {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  fulfillmentType: "DELIVERY" | "PICKUP";
  contactName: string;
  contactPhone: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryRegion?: GhanaRegion;
  deliveryPhone?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;

  items: RiderOrderItem[];

  buyer: {
    id: string;
    user: {
      id: string;
      fullName: string;
      phone: string;
      avatar?: string;
    };
  };

  delivery?: RiderOrderDelivery;

  totalItems: number;
  pickupLocation: string;
  pickupPhone: string;
  farmName: string;
}

export interface PendingAssignment {
  id: string;
  segmentId: string;
  riderId: string;
  status: RiderAssignmentStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;

  order: {
    id: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    totalAmount: number;
    fulfillmentType: "DELIVERY" | "PICKUP";
    contactName: string;
    contactPhone: string;
    deliveryAddress?: string;
    deliveryCity?: string;
    deliveryRegion?: GhanaRegion;
    deliveryPhone?: string;
    notes?: string;
    createdAt: string;

    items: RiderOrderItem[];

    buyer: {
      id: string;
      user: {
        id: string;
        fullName: string;
        phone: string;
        avatar?: string;
      };
    };

    delivery?: RiderOrderDelivery;
  };

  pickupLocation: string;
  pickupPhone: string;
  farmName: string;
  dropoffAddress: string;
  dropoffPhone: string;
  buyerName: string;
  totalItems: number;
  estimatedDistance?: number;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantDetails?: (Farmer | Buyer)[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: Date;
}

export type GhanaRegion =
  | "GREATER_ACCRA"
  | "ASHANTI"
  | "WESTERN"
  | "EASTERN"
  | "CENTRAL"
  | "VOLTA"
  | "NORTHERN"
  | "UPPER_EAST"
  | "UPPER_WEST"
  | "BRONG_AHAFO"
  | "WESTERN_NORTH"
  | "AHAFO"
  | "BONO_EAST"
  | "OTI"
  | "NORTH_EAST"
  | "SAVANNAH";

export type ProductCategory =
  | "Grains & Cereals"
  | "Nuts & Seeds"
  | "Legumes & Pulses"
  | "Oils & Oil Crops"
  | "Fruits"
  | "Vegetables"
  | "Tubers & Roots"
  | "Processed Farm Products"
  | "Spices & Herbs"
  | "Livestock & Poultry"
  | "Fish & Aquaculture";

export type ProductUnit =
  | "kg"
  | "g"
  | "bunch"
  | "bundle"
  | "piece"
  | "dozen"
  | "crate"
  | "bag"
  | "basket"
  | "litre"
  | "bottle"
  | "tuber";
