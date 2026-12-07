import axios from 'axios';
import { getToken } from '../auth/session';
import { Flight, Hotel, FlightSearchParams, HotelSearchParams, User } from '../types';

interface AuthResult {
  token: string;
  user: User;
}

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Drops empty-string params so unset sort/filters are not sent. */
function withoutEmpty<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)) as Partial<T>;
}

export async function register(name: string, email: string, password: string) {
  const { data } = await api.post('/auth/register', { name, email, password });
  return data as AuthResult;
}

export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password });
  return data as AuthResult;
}

export async function getAirports() {
  const { data } = await api.get('/flights/airports');
  return (data as { airports: string[] }).airports;
}

export async function searchFlights(params: FlightSearchParams) {
  const { data } = await api.get('/flights/search', { params: withoutEmpty(params) });
  return data as { flights: Flight[]; total?: number; message?: string };
}

export async function searchHotels(params: HotelSearchParams) {
  const { data } = await api.get('/hotels/search', { params: withoutEmpty(params) });
  return data as { hotels: Hotel[]; nights: number; total?: number; message?: string };
}
