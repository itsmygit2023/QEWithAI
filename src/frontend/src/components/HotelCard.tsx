import { Hotel, NotFound } from '../types';

interface Props {
  hotel: Hotel;
  nights: number;
  guests: number;
}

function Stars({ count }: { count: number | NotFound }) {
  if (typeof count !== 'number') return <span className="text-sm text-gray-600">{count}</span>;
  return (
    <span className="text-yellow-400 text-sm" aria-label={`${count} stars`}>
      {'★'.repeat(count)}{'☆'.repeat(5 - count)}
    </span>
  );
}

export default function HotelCard({ hotel, nights, guests }: Props) {
  const total = hotel.price_per_night * nights;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all">
      <div className="flex gap-4">
        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-bold text-gray-900 text-base">{hotel.name}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <Stars count={hotel.star_rating} />
                <span className="text-xs text-gray-500">{hotel.city}</span>
              </div>
            </div>
          </div>

          <p className="text-sm text-gray-600 mt-2 line-clamp-2">{hotel.description}</p>

          {/* Amenities */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {hotel.amenities.slice(0, 5).map((a) => (
              <span
                key={a}
                className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full"
              >
                {a}
              </span>
            ))}
            {hotel.amenities.length > 5 && (
              <span className="text-xs text-gray-600">+{hotel.amenities.length - 5} more</span>
            )}
          </div>

          <div className="flex items-center gap-3 mt-3">
            <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded">
              {typeof hotel.rating === 'number' ? hotel.rating.toFixed(1) : hotel.rating}
            </span>
            <span className="text-xs text-gray-500">{hotel.reviews_count.toLocaleString()} reviews</span>
            {hotel.free_cancellation && (
              <span className="text-xs text-green-600 font-medium">✓ Free cancellation</span>
            )}
          </div>
        </div>

        {/* Price */}
        <div className="text-right shrink-0 flex flex-col justify-between">
          <div>
            <div className="text-2xl font-bold text-blue-600">${hotel.price_per_night}</div>
            <div className="text-xs text-gray-500">per night</div>
            {nights > 1 && (
              <div className="text-sm font-semibold text-gray-700 mt-1">
                ${total} total
              </div>
            )}
            {nights > 1 && (
              <div className="text-xs text-gray-600">{nights} nights · {guests} guest{guests > 1 ? 's' : ''}</div>
            )}
          </div>
          <button className="mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors">
            Select
          </button>
        </div>
      </div>
    </div>
  );
}
