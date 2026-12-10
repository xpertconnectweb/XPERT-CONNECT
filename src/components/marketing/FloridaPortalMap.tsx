'use client'

import 'leaflet/dist/leaflet.css'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { Circle, CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import { FLORIDA_BOUNDS, RADIUS_MILES, spreadPins, type ClientPoint, type MapView, type Pro, type RankedPro } from './florida-demo'

/**
 * The Leaflet half of the home hero's Florida map: tiles, the network, the
 * client, the radius, the numbered pins and the line. State lives in
 * `useFloridaDemo`; this only draws it and reports clicks.
 *
 * Loaded with `next/dynamic({ ssr: false })`, and only from 1024px, where
 * the portal window is shown. The picture is aria-hidden, so the map takes
 * no focus: no keyboard handler, no tab stop, a credit without a link.
 *
 * Standard OpenStreetMap tiles, as on the portal map: the client chose
 * them. The global `.leaflet-tile-pane` filter in globals.css applies here
 * too, so both maps read the same.
 */

const NAVY = '#1a2a4a'
const GOLD = '#d4a84b'
const GOLD_DARK = '#b8923f'
const METERS_PER_MILE = 1609.344

/**
 * Below this zoom the whole state is on screen and five pins within a few
 * miles of each other would land on top of one another, so the state view
 * shows the network and the client, and the numbered pins, line and
 * distance appear once the map is closer in.
 */
const DETAIL_ZOOM = 8.25

/** Room for what floats over the map: search and chips above, the result below, the 3rem the window bleeds off-screen on the right. */
const STATE_PADDING = { paddingTopLeft: [16, 118] as [number, number], paddingBottomRight: [80, 16] as [number, number] }
const AREA_PADDING = { paddingTopLeft: [40, 150] as [number, number], paddingBottomRight: [96, 150] as [number, number] }

export interface FloridaPortalMapProps {
  pros: readonly Pro[]
  anchor: ClientPoint
  nearest: readonly RankedPro[]
  selectedId?: string
  view: MapView
  viewSeq: number
  reducedMotion: boolean
  onPick: (id: string) => void
  onMapClick: (lat: number, lng: number) => void
}

/**
 * Memoised: the window around it re-renders every couple of seconds (the
 * status track walks), and nothing on the map depends on that.
 */
export default memo(FloridaPortalMap)

function FloridaPortalMap(props: FloridaPortalMapProps) {
  // On a touch screen (an iPad in landscape is wide enough for this map) a
  // one-finger drag must scroll the page, not pan the map: with dragging
  // off, Leaflet's container takes `touch-action: pan-x pan-y`. Taps, pinch
  // zoom and the +/- buttons still work. A mouse drags as usual.
  const [coarse] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
  return (
    <MapContainer
      bounds={FLORIDA_BOUNDS}
      boundsOptions={STATE_PADDING}
      zoomSnap={0.25}
      zoomDelta={0.5}
      minZoom={5.5}
      maxZoom={11}
      maxBounds={[
        [22.5, -90.5],
        [33.0, -77.0],
      ]}
      maxBoundsViscosity={0.8}
      dragging={!coarse}
      scrollWheelZoom={false}
      keyboard={false}
      zoomControl={false}
      preferCanvas
      className="xc-hero-map h-full w-full"
      style={{ background: '#aad3df' }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap contributors"
        maxZoom={19}
      />
      <ZoomControl position="bottomright" />
      <Scene {...props} />
    </MapContainer>
  )
}

function Scene({ pros, anchor, nearest, selectedId, view, viewSeq, reducedMotion, onPick, onMapClick }: FloridaPortalMapProps) {
  const map = useMap()
  const [zoom, setZoom] = useState(() => map.getZoom())

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
    click: (e) => onMapClick(e.latlng.lat, e.latlng.lng),
  })

  // An illustration: out of the tab order, and the credit without a link.
  useEffect(() => {
    const container = map.getContainer()
    container.tabIndex = -1
    map.attributionControl?.setPrefix(false)
  }, [map])

  // Fit the view whenever the state asks for it. The first time, the map
  // already opened on the whole state; flying there again would only
  // cancel the tiles it is loading.
  const fitted = useRef(false)
  useEffect(() => {
    if (!fitted.current) {
      fitted.current = true
      if (view === 'state') return
    }
    const animate = !reducedMotion
    if (view === 'state') {
      map.flyToBounds(FLORIDA_BOUNDS, { ...STATE_PADDING, animate, duration: animate ? 1.3 : 0 })
      return
    }
    const points: L.LatLngExpression[] = [[anchor.lat, anchor.lng], ...nearest.map((p) => [p.lat, p.lng] as L.LatLngExpression)]
    // At least a few miles across, so a client with a clinic next door
    // still sees the neighbourhood rather than one street.
    const bounds = L.latLngBounds(points).extend(L.latLng(anchor.lat, anchor.lng).toBounds(6 * METERS_PER_MILE))
    map.flyToBounds(bounds, { ...AREA_PADDING, maxZoom: 11, animate, duration: animate ? 1.4 : 0 })
    // Only the sequence number moves the camera: a new pick inside the same
    // view must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewSeq, map])

  const detail = zoom >= DETAIL_ZOOM
  const selected = nearest.find((p) => p.id === selectedId)

  // Pins that share a point, or nearly, step apart on screen at this zoom,
  // and off the client's own marker.
  const shown = useMemo(() => {
    const client = map.project([anchor.lat, anchor.lng], zoom)
    const spread = spreadPins(
      nearest.map((p) => {
        const at = map.project([p.lat, p.lng], zoom)
        return [at.x, at.y] as [number, number]
      }),
      28,
      [[client.x, client.y]]
    )
    return nearest.map((p, i) => ({ pro: p, at: map.unproject(spread[i], zoom) }))
  }, [nearest, anchor, map, zoom])
  const selectedAt = shown.find((s) => s.pro.id === selected?.id)?.at
  // A short line has no room for its label in the middle; the distance
  // then sits beside the chosen pin, on the side away from the client so
  // it never covers the client's dot.
  const clientPx = map.project([anchor.lat, anchor.lng], zoom)
  const selectedPx = selectedAt ? map.project(selectedAt, zoom) : undefined
  const labelOnLine = selectedPx !== undefined && clientPx.distanceTo(selectedPx) >= 90
  const labelSide: 'left' | 'right' = selectedPx && selectedPx.x < clientPx.x ? 'left' : 'right'
  const distance = selected ? `${selected.miles.toFixed(1)} mi` : ''

  const clientIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        html: '<span class="relative flex h-[18px] w-[18px] items-center justify-center"><span class="absolute h-[18px] w-[18px] animate-radar rounded-full bg-blue-500/60"></span><span class="relative h-[14px] w-[14px] rounded-full bg-blue-600 shadow-md ring-[3px] ring-white"></span></span>',
      }),
    []
  )

  return (
    <>
      {/* The network: every professional of this type in Florida. */}
      {pros.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={detail ? 3.5 : 2.5}
          interactive={false}
          pathOptions={{ color: '#ffffff', weight: 1, opacity: 0.9, fillColor: NAVY, fillOpacity: 0.72 }}
        />
      ))}

      {/* The client's search radius, to scale. */}
      <Circle
        center={[anchor.lat, anchor.lng]}
        radius={RADIUS_MILES * METERS_PER_MILE}
        interactive={false}
        pathOptions={{ color: GOLD_DARK, weight: 2, dashArray: '6 5', fillColor: GOLD, fillOpacity: 0.14 }}
      />

      {detail && selected && selectedAt && (
        <Polyline
          key={`${anchor.lat},${anchor.lng}-${selected.id}`}
          positions={[[anchor.lat, anchor.lng], selectedAt]}
          interactive={false}
          pathOptions={{ color: NAVY, weight: 2.5, dashArray: '6 5', lineCap: 'round' }}
        >
          {labelOnLine && (
            <Tooltip permanent direction="center" className="xc-distance-tip" opacity={1}>
              {distance}
            </Tooltip>
          )}
        </Polyline>
      )}

      {detail &&
        shown.map(({ pro, at }) => {
          const active = pro.id === selected?.id
          return (
            <Marker
              key={pro.id}
              position={at}
              keyboard={false}
              zIndexOffset={active ? 1000 : 500 - pro.n}
              icon={pinIcon(pro.n, active)}
              eventHandlers={{
                click: () => onPick(pro.id),
                mouseover: () => onPick(pro.id),
              }}
            >
              {active && !labelOnLine && (
                <Tooltip
                  key={`${pro.id}-${distance}-${labelSide}`}
                  permanent
                  direction={labelSide}
                  offset={[labelSide === 'right' ? 14 : -14, 0]}
                  className="xc-distance-tip"
                  opacity={1}
                >
                  {distance}
                </Tooltip>
              )}
            </Marker>
          )
        })}

      <Marker position={[anchor.lat, anchor.lng]} icon={clientIcon} keyboard={false} interactive={false} zIndexOffset={2000} />
    </>
  )
}

/**
 * The numbered pin: gold, or navy with a gold ring when chosen, as in the
 * portal pictures. One icon object per look, reused: a new object on every
 * render makes Leaflet swap the pin's element, which replays its pop-in
 * animation each time the result card ticks.
 */
const PIN_ICONS = new Map<string, L.DivIcon>()
function pinIcon(n: number, active: boolean): L.DivIcon {
  const key = `${n}-${active}`
  const cached = PIN_ICONS.get(key)
  if (cached) return cached
  const icon = buildPinIcon(n, active)
  PIN_ICONS.set(key, icon)
  return icon
}

function buildPinIcon(n: number, active: boolean): L.DivIcon {
  const size = active ? 32 : 24
  const look = active
    ? 'bg-navy text-[13px] text-gold-light ring-[3px] ring-gold shadow-lg'
    : 'bg-gold text-[11px] text-navy-dark ring-2 ring-navy/80 shadow-md hover:bg-gold-light'
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span class="flex h-full w-full animate-pin-pop cursor-pointer items-center justify-center rounded-full font-heading font-extrabold ${look}">${n}</span>`,
  })
}
