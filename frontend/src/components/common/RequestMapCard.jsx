import { MAP_PINS } from '../../data/mockData'

export default function RequestMapCard({
  activeBloodGroup,
  activeRequestId,
  radiusLabel = 'Within 5 km',
  onPinClick,
  heightClass = 'h-[300px] sm:h-[380px] lg:h-[490px]',
}) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-[16px] bg-surface ${heightClass}`}
    >
      <img
        src="/assets/maps/puducherry-street-map.png"
        alt="Illustrative Puducherry street map showing nearby blood requests"
        className="h-full w-full object-cover object-center"
      />

      {/* Radius badge */}
      <div className="absolute top-4 left-4 flex h-[36px] items-center justify-center rounded-[10px] border border-border bg-white px-4 shadow-sm">
        <span className="text-[13px] font-semibold text-ink">
          {radiusLabel}
        </span>
      </div>

      {/* Interactive blood group pins */}
      {MAP_PINS.map((pin) => {
        const isActive =
          (activeRequestId && activeRequestId === pin.requestId) ||
          (!activeRequestId && activeBloodGroup === pin.bloodGroup)

        return (
          <button
            key={pin.id}
            type="button"
            onClick={() => onPinClick?.(pin)}
            title={`${pin.hospital} (${pin.bloodGroup})`}
            style={{ top: pin.top, left: pin.left }}
            className={`absolute flex h-[40px] w-[48px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-[15px] font-semibold text-white shadow-md transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isActive
                ? 'z-10 scale-110 bg-brand ring-4 ring-brand/25'
                : 'bg-ink hover:bg-brand'
            }`}
          >
            {pin.bloodGroup}
          </button>
        )
      })}
    </div>
  )
}
