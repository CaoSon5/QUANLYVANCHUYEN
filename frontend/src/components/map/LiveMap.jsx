// Đặt vào: frontend\src\components\map\LiveMap.jsx
// Bản đồ OpenStreetMap (thư viện leaflet, cài: npm install leaflet). Không cần API key.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './map.css';

const HCM = [10.7769, 106.7009];

// Chấm tròn vẽ bằng CSS nên không cần ảnh biểu tượng của leaflet
const makeIcon = (tone) =>
  L.divIcon({
    className: 'map-pin',
    html: `<span class="map-dot map-dot-${tone}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });

// Nội dung bong bóng: dựng bằng textContent để tên người dùng không chèn được mã HTML
function popupNode(m) {
  const box = document.createElement('div');
  const title = document.createElement('b');
  title.textContent = m.title;
  box.appendChild(title);
  (m.lines ?? []).forEach((text) => {
    const line = document.createElement('div');
    line.textContent = text;
    box.appendChild(line);
  });
  return box;
}

// markers: [{ id, lat, lng, tone: 'live' | 'sim' | 'stale' | 'order', title, lines: [] }]
// selectedId: chọn một chấm thì bản đồ bay tới và mở bong bóng
// fitSignal: đổi giá trị này để bản đồ căn lại cho thấy tất cả các chấm
export default function LiveMap({ markers, selectedId = null, fitSignal = 0, height = 480 }) {
  const box = useRef(null);
  const mapRef = useRef(null);
  const items = useRef(new Map());
  const fitted = useRef(false);
  const latest = useRef(markers);
  latest.current = markers;

  const fit = () => {
    const map = mapRef.current;
    const list = latest.current;
    if (!map || list.length === 0) return;
    if (list.length === 1) {
      map.setView([list[0].lat, list[0].lng], 15);
    } else {
      map.fitBounds(L.latLngBounds(list.map((m) => [m.lat, m.lng])), { padding: [40, 40], maxZoom: 16 });
    }
  };

  // Khởi tạo bản đồ một lần
  useEffect(() => {
    const map = L.map(box.current).setView(HCM, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 0);

    const currentItems = items.current;
    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
      currentItems.clear();
      fitted.current = false;
    };
  }, []);

  // Đồng bộ các chấm mỗi khi dữ liệu đổi
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const seen = new Set();
    markers.forEach((m) => {
      seen.add(m.id);
      const node = popupNode(m);
      let item = items.current.get(m.id);
      if (!item) {
        const marker = L.marker([m.lat, m.lng], { icon: makeIcon(m.tone), title: m.title }).addTo(map);
        marker.bindPopup(node);
        item = { marker, tone: m.tone };
        items.current.set(m.id, item);
      } else {
        item.marker.setLatLng([m.lat, m.lng]);
        if (item.tone !== m.tone) {
          item.marker.setIcon(makeIcon(m.tone));
          item.tone = m.tone;
        }
        item.marker.getPopup()?.setContent(node);
      }
    });

    items.current.forEach((item, id) => {
      if (!seen.has(id)) {
        item.marker.remove();
        items.current.delete(id);
      }
    });

    // Lần đầu có dữ liệu thì căn bản đồ cho thấy tất cả
    if (!fitted.current && markers.length > 0) {
      fit();
      fitted.current = true;
    }
  }, [markers]);

  // Bấm nút "Căn lại"
  useEffect(() => {
    if (fitSignal) fit();
  }, [fitSignal]);

  // Chọn một shipper trong danh sách
  useEffect(() => {
    const map = mapRef.current;
    const item = selectedId ? items.current.get(selectedId) : null;
    if (!map || !item) return;
    map.flyTo(item.marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.6 });
    item.marker.openPopup();
  }, [selectedId]);

  return <div ref={box} className="map-box" style={{ height }} />;
}
