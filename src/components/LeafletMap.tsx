import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CATEGORY_COLOR_MAP } from '../utils/civicLogic';
import type { IssueCategory, IssueReport } from '../types/civic';

interface LeafletMapProps {
  issues: IssueReport[];
  selectedIssueId?: string | null;
  onSelectIssue?: (issue: IssueReport) => void;
  pickerMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
}

function getMarkerSvg(category: IssueCategory, isSelected: boolean): string {
  const color = CATEGORY_COLOR_MAP[category] || '#A8F36B';
  const size = isSelected ? 34 : 26;
  const ring = isSelected ? `<circle cx="16" cy="16" r="14" stroke="#F1F3ED" stroke-width="2" fill="none"/>` : '';

  let innerShape = `<circle cx="16" cy="16" r="6" fill="${color}" stroke="#101310" stroke-width="2"/>`;
  if (category === 'Road Damage') {
    innerShape = `<polygon points="16,6 26,24 6,24" fill="${color}" stroke="#101310" stroke-width="2"/>`;
  } else if (category === 'Streetlights') {
    innerShape = `<rect x="10" y="10" width="12" height="12" transform="rotate(45 16 16)" fill="${color}" stroke="#101310" stroke-width="2"/>`;
  } else if (category === 'Water Leakage' || category === 'Drainage') {
    innerShape = `<rect x="9" y="9" width="14" height="14" rx="3" fill="${color}" stroke="#101310" stroke-width="2"/>`;
  } else if (category === 'Public Safety') {
    innerShape = `<polygon points="16,5 20,12 27,13 22,18 23,26 16,22 9,26 10,18 5,13 12,12" fill="${color}" stroke="#101310" stroke-width="1.5"/>`;
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${ring}${innerShape}</svg>`;
}

export function LeafletMap({
  issues,
  selectedIssueId,
  onSelectIssue,
  pickerMode = false,
  pickedCoords,
  onPickCoords,
  center = [47.6085, -122.334],
  zoom = 13,
  heightClass = 'h-[480px]',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      className: 'civic-map-tiles',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!pickerMode) return;
    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickCoords?.({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      });
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onPickCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const issue of issues) {
      const isSelected = issue.id === selectedIssueId;
      const icon = L.divIcon({
        className: 'civic-marker-icon',
        html: getMarkerSvg(issue.category, isSelected),
        iconSize: isSelected ? [34, 34] : [26, 26],
        iconAnchor: isSelected ? [17, 17] : [13, 13],
      });

      const marker = L.marker([issue.latitude, issue.longitude], {
        icon,
        title: `${issue.id}: ${issue.title}`,
      });

      marker.on('click', () => {
        onSelectIssue?.(issue);
      });

      marker.bindTooltip(`${issue.id} · ${issue.category}`, {
        direction: 'top',
        offset: [0, -10],
      });

      marker.addTo(layer);
    }

    if (selectedIssueId) {
      const selected = issues.find((i) => i.id === selectedIssueId);
      if (selected) {
        map.panTo([selected.latitude, selected.longitude], { animate: true });
      }
    }
  }, [issues, selectedIssueId, onSelectIssue]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }

    if (pickerMode && pickedCoords) {
      const pinIcon = L.divIcon({
        className: 'civic-picker-pin',
        html: `<svg width="34" height="34" viewBox="0 0 34 34" xmlns="http://www.w3.org/2000/svg">
          <circle cx="17" cy="17" r="14" fill="rgba(168,243,107,0.2)" stroke="#A8F36B" stroke-width="2"/>
          <circle cx="17" cy="17" r="6" fill="#A8F36B"/>
        </svg>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      pickerMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: pinIcon,
      }).addTo(map);
    }
  }, [pickerMode, pickedCoords]);

  return (
    <div
      data-testid="civic-leaflet-map"
      className={`relative w-full ${heightClass} rounded-lg overflow-hidden border border-white/[0.09] bg-[#141914] civic-grid-bg`}
    >
      <div ref={containerRef} className="w-full h-full z-10" />
    </div>
  );
}
