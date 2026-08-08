export interface Service {
	id: number;
	name: string;
	slug: string;
	duration_min: number;
	price: number;
	status: 'active' | 'inactive';
	sort_order: number;
}

export interface BookingService {
	service_id: number;
	name: string;
	price: number;
	duration: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export interface Booking {
	id: number;
	uuid: string;
	customer_name: string;
	customer_phone: string;
	booking_date: string; // YYYY-MM-DD
	booking_time: string; // HH:MM
	status: BookingStatus;
	total_price: number;
	duration_min: number;
	special_requests: string | null;
	created_at: string;
	services: BookingService[];
}

export interface Slot {
	time: string; // HH:MM
	available: boolean;
}

export interface Availability {
	date: string;
	day_status: 'available' | 'holiday' | 'maintenance' | 'vacation' | 'busy';
	reason?: string;
	slots: Slot[];
}

export interface BlockedSlot {
	id: number;
	block_date: string;
	block_time: string | null;
	type: 'holiday' | 'maintenance' | 'vacation' | 'busy';
	reason: string | null;
}

export interface PublicConfig {
	business_name: string;
	currency: string;
	timezone: string;
	logo_url: string;
	day_start: string;
	day_end: string;
	slot_minutes: number;
}

export interface Paginated<T> {
	items: T[];
	total: number;
	totalPages: number;
}

export interface SmsDevice {
	id: number;
	device_uuid: string;
	label: string;
	status: 'online' | 'offline';
	last_seen: string | null;
	daily_quota: number;
	sent_today: number;
	remaining: number;
}

export interface NewDevice extends SmsDevice {
	token: string; // shown once at creation
	api_url: string;
}

export interface SmsLogEntry {
	id: number;
	booking_id: number | null;
	device_id: number | null;
	phone: string;
	message: string;
	type: 'confirmation' | 'thank_you' | 'manual';
	status: 'queued' | 'sending' | 'sent' | 'failed' | 'delivered';
	created_at: string;
	sent_at: string | null;
}
