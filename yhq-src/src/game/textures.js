// Yoʻl belgilari va sirt teksturalari — Canvas orqali chiziladi (OʻzR YHQ ilovasidagi belgilar koʻrinishiga yaqin).
import * as THREE from "three";
import { SIGNS, signURI } from "../avto/signs.js";

const texCache = new Map();
const RED = "#d71920", BLUE = "#1a5fb4", YEL = "#f6c400", BLK = "#111";

function cnv(w = 256, h = 256) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

function person(x, y, s, g, walk = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = BLK; g.strokeStyle = BLK; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.arc(0, -38, 8, 0, 7); g.fill();
  g.lineWidth = 9;
  g.beginPath(); g.moveTo(0, -28); g.lineTo(-2, 2); g.stroke();
  g.lineWidth = 7;
  if (walk) {
    g.beginPath(); g.moveTo(-2, 2); g.lineTo(-14, 24); g.lineTo(-18, 34); g.stroke();
    g.beginPath(); g.moveTo(-2, 2); g.lineTo(10, 20); g.lineTo(18, 32); g.stroke();
    g.beginPath(); g.moveTo(0, -22); g.lineTo(-14, -6); g.stroke();
    g.beginPath(); g.moveTo(0, -22); g.lineTo(14, -10); g.lineTo(18, 0); g.stroke();
  } else {
    g.beginPath(); g.moveTo(-2, 2); g.lineTo(-8, 34); g.stroke();
    g.beginPath(); g.moveTo(-2, 2); g.lineTo(6, 34); g.stroke();
  }
  g.restore();
}

function car(x, y, s, g, col = BLK) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col;
  g.beginPath(); g.roundRect(-26, -10, 52, 20, 5); g.fill();
  g.beginPath(); g.roundRect(-16, -24, 32, 18, 6); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-12, -20, 24, 10, 3); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(-15, 11, 7, 0, 7); g.arc(15, 11, 7, 0, 7); g.fill();
  g.restore();
}

function triangle(g, up = true) {
  const W = 256;
  g.fillStyle = RED; g.beginPath();
  if (up) { g.moveTo(W / 2, 10); g.lineTo(W - 8, W - 28); g.lineTo(8, W - 28); }
  else { g.moveTo(8, 28); g.lineTo(W - 8, 28); g.lineTo(W / 2, W - 10); }
  g.closePath(); g.fill();
  g.fillStyle = "#fff"; g.beginPath();
  if (up) { g.moveTo(W / 2, 48); g.lineTo(W - 40, W - 46); g.lineTo(40, W - 46); }
  else { g.moveTo(40, 46); g.lineTo(W - 40, 46); g.lineTo(W / 2, W - 48); }
  g.closePath(); g.fill();
}

function ringCircle(g, fill = "#fff", ring = RED) {
  g.fillStyle = ring; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill();
  g.fillStyle = fill; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill();
}

function blueSquare(g) {
  g.fillStyle = "#fff"; g.beginPath(); g.roundRect(4, 4, 248, 248, 22); g.fill();
  g.fillStyle = BLUE; g.beginPath(); g.roundRect(14, 14, 228, 228, 16); g.fill();
}

const DRAW = {
  speed(g, o) { ringCircle(g); g.fillStyle = BLK; g.font = "bold 112px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(o.n), 128, 136); },
  speedEnd(g, o) {
    g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = "#555"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "#666"; g.font = "bold 104px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(o.n), 128, 136);
    g.strokeStyle = BLK; g.lineWidth = 6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(50 + i * 14, 210 + i * 14 - 28); g.lineTo(206 + i * 14, 54 + i * 14 - 28 + 28); g.stroke(); }
  },
  stop(g) {
    g.fillStyle = "#fff"; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(128 + 126 * Math.cos(a), 128 + 126 * Math.sin(a)); }
    g.closePath(); g.fill();
    g.fillStyle = RED; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(128 + 116 * Math.cos(a), 128 + 116 * Math.sin(a)); }
    g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.font = "bold 76px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("STOP", 128, 132);
  },
  yield(g) { triangle(g, false); },
  main(g) {
    g.save(); g.translate(128, 128); g.rotate(Math.PI / 4);
    g.fillStyle = "#fff"; g.fillRect(-88, -88, 176, 176); g.strokeStyle = "#333"; g.lineWidth = 3; g.strokeRect(-88, -88, 176, 176);
    g.fillStyle = YEL; g.fillRect(-62, -62, 124, 124); g.restore();
  },
  noEntry(g) { g.fillStyle = RED; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(40, 106, 176, 44); },
  noOvertake(g) { ringCircle(g); car(96, 140, 1.25, g, RED); car(162, 140, 1.25, g, BLK); },
  noOvertakeEnd(g) {
    g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = "#555"; g.lineWidth = 4; g.stroke();
    car(96, 140, 1.2, g, "#777"); car(162, 140, 1.2, g, "#777");
    g.strokeStyle = BLK; g.lineWidth = 6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(40 + i * 14, 206 + i * 14 - 28); g.lineTo(200 + i * 14, 46 + i * 14); g.stroke(); }
  },
  noStopping(g) { ringCircle(g, BLUE); g.strokeStyle = RED; g.lineWidth = 26; g.beginPath(); g.moveTo(60, 60); g.lineTo(196, 196); g.moveTo(196, 60); g.lineTo(60, 196); g.stroke(); },
  noParking(g) { ringCircle(g, BLUE); g.strokeStyle = RED; g.lineWidth = 26; g.beginPath(); g.moveTo(60, 60); g.lineTo(196, 196); g.stroke(); },
  crosswalk(g) {
    blueSquare(g);
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(128, 34); g.lineTo(226, 218); g.lineTo(30, 218); g.closePath(); g.fill();
    g.fillStyle = BLK; for (let i = 0; i < 5; i++) g.fillRect(62 + i * 28, 196, 16, 14);
    person(128, 150, 1.25, g);
  },
  children(g) { triangle(g); person(108, 160, 1.05, g); person(150, 172, 0.8, g); },
  pedestrians(g) { triangle(g); person(128, 160, 1.15, g); g.fillStyle = BLK; for (let i = 0; i < 4; i++) g.fillRect(72 + i * 30, 200, 16, 8); },
  slippery(g) {
    triangle(g); car(128, 130, 1.0, g);
    g.strokeStyle = BLK; g.lineWidth = 5; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(128 + s * 14, 158); g.bezierCurveTo(128 + s * 40, 175, 128 - s * 10, 190, 128 + s * 30, 208); }
    g.stroke();
  },
  railBarrier(g) {
    triangle(g); g.fillStyle = BLK; g.fillRect(70, 150, 116, 12); g.fillRect(70, 176, 116, 12);
    for (let i = 0; i < 5; i++) g.fillRect(74 + i * 26, 140, 10, 58);
  },
  railNoBarrier(g) {
    triangle(g); g.fillStyle = BLK;
    g.beginPath(); g.roundRect(74, 136, 90, 46, 6); g.fill(); g.fillRect(150, 112, 26, 70); g.fillRect(84, 112, 16, 26);
    g.beginPath(); g.arc(92, 192, 11, 0, 7); g.arc(124, 192, 11, 0, 7); g.arc(160, 192, 11, 0, 7); g.fill();
  },
  crossbuck(g) {
    g.translate(128, 128);
    for (const r of [Math.PI / 4.6, -Math.PI / 4.6]) {
      g.save(); g.rotate(r); g.fillStyle = "#fff"; g.fillRect(-124, -20, 248, 40); g.strokeStyle = RED; g.lineWidth = 3; g.strokeRect(-124, -20, 248, 40);
      g.fillStyle = RED; for (let i = -3; i <= 3; i += 2) g.fillRect(i * 31 - 15, -20, 31, 40); g.restore();
    }
  },
  busLane(g) {
    blueSquare(g); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(56, 60, 144, 96, 14); g.fill();
    g.fillStyle = BLUE; g.font = "bold 70px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("A", 128, 112);
    g.fillStyle = "#fff"; g.fillRect(118, 170, 20, 60); g.beginPath(); g.moveTo(98, 186); g.lineTo(128, 150); g.lineTo(158, 186); g.fill();
  },
  fuel(g) {
    blueSquare(g); g.fillStyle = "#fff"; g.fillRect(44, 40, 168, 176);
    g.fillStyle = BLK; g.fillRect(84, 74, 64, 112); g.fillStyle = "#fff"; g.fillRect(94, 86, 44, 30);
    g.strokeStyle = BLK; g.lineWidth = 8; g.beginPath(); g.moveTo(148, 100); g.lineTo(172, 112); g.lineTo(172, 166); g.lineTo(158, 170); g.stroke(); g.fillStyle = BLK; g.fillRect(76, 186, 80, 12);
  },
  service(g) {
    blueSquare(g); g.fillStyle = "#fff"; g.fillRect(44, 40, 168, 176);
    g.save(); g.translate(128, 128); g.rotate(-Math.PI / 4); g.fillStyle = BLK; g.fillRect(-12, -60, 24, 110);
    g.beginPath(); g.arc(0, -64, 28, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(-9, -96, 18, 34); g.restore();
  },
  oneWay(g) { blueSquare(g); g.fillStyle = "#fff"; g.fillRect(110, 92, 36, 132); g.beginPath(); g.moveTo(64, 108); g.lineTo(128, 32); g.lineTo(192, 108); g.fill(); },
  straight(g) { g.fillStyle = BLUE; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(110, 96, 36, 124); g.beginPath(); g.moveTo(66, 112); g.lineTo(128, 36); g.lineTo(190, 112); g.fill(); },
  camera(g) {
    blueSquare(g); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(56, 94, 144, 86, 12); g.fill(); g.fillRect(84, 76, 40, 22);
    g.fillStyle = BLUE; g.beginPath(); g.arc(128, 137, 30, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 137, 16, 0, 7); g.fill();
  },
  roadworks(g) {
    triangle(g); person(112, 160, 1.0, g, false);
    g.strokeStyle = BLK; g.lineWidth = 6; g.beginPath(); g.moveTo(120, 140); g.lineTo(160, 190); g.stroke();
    g.fillStyle = BLK; g.beginPath(); g.moveTo(140, 200); g.lineTo(196, 200); g.lineTo(170, 176); g.fill();
  },
  police(g) { blueSquare(g); g.fillStyle = "#fff"; g.font = "bold 58px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("YPX", 128, 104); g.font = "bold 34px Arial"; g.fillText("POST", 128, 160); },
  school(g) { triangle(g); person(104, 164, 0.9, g); person(152, 164, 0.9, g); },
  residential(g) {
    blueSquare(g); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(60, 130); g.lineTo(128, 64); g.lineTo(196, 130); g.fill(); g.fillRect(78, 128, 100, 84);
    g.fillStyle = BLUE; g.fillRect(112, 160, 32, 52);
  }
};

export const SIGN_NAMES = {
  speed: "Maksimal tezlikni cheklash", speedEnd: "Tezlik cheklovi tugashi", stop: "Toʻxtamasdan harakatlanish taqiqlangan (STOP)", yield: "Yoʻl bering",
  main: "Asosiy yoʻl", noEntry: "Kirish taqiqlangan", noOvertake: "Quvib oʻtish taqiqlangan", noOvertakeEnd: "Quvib oʻtish taqiqlangan zonaning oxiri", noStopping: "Toʻxtash taqiqlangan", noParking: "Toʻxtab turish taqiqlangan",
  crosswalk: "Piyodalar oʻtish joyi", children: "Bolalar", pedestrians: "Piyodalar oʻtish joyi (ogohlantiruvchi)", slippery: "Sirpanchiq yoʻl",
  railBarrier: "Shlagbaumli temir yoʻl kesishmasi", railNoBarrier: "Shlagbaumsiz temir yoʻl kesishmasi", crossbuck: "Bir izli temir yoʻl", busLane: "Yoʻnalishli transport vositalari uchun boʻlak",
  fuel: "Yonilgʻi quyish shoxobchasi", service: "Texnik xizmat koʻrsatish", oneWay: "Bir tomonlama harakatlanish yoʻli", straight: "Toʻgʻriga harakatlanish",
  camera: "Foto-video qayd etish", roadworks: "Yoʻl ishlari", police: "YPX posti", school: "Bolalar (maktab hududi)", residential: "Turar-joy dahasi"
};
export const SIGN_GROUP = {
  speed: "Taqiqlovchi", speedEnd: "Taqiqlovchi", stop: "Imtiyoz", yield: "Imtiyoz", main: "Imtiyoz", noEntry: "Taqiqlovchi", noOvertake: "Taqiqlovchi", noOvertakeEnd: "Taqiqlovchi",
  noStopping: "Taqiqlovchi", noParking: "Taqiqlovchi", crosswalk: "Axborot-koʻrsatkich", children: "Ogohlantiruvchi", pedestrians: "Ogohlantiruvchi",
  slippery: "Ogohlantiruvchi", railBarrier: "Ogohlantiruvchi", railNoBarrier: "Ogohlantiruvchi", crossbuck: "Ogohlantiruvchi", busLane: "Axborot-koʻrsatkich",
  fuel: "Servis", service: "Servis", oneWay: "Axborot-koʻrsatkich", straight: "Buyuruvchi", camera: "Axborot-koʻrsatkich", roadworks: "Ogohlantiruvchi",
  police: "Axborot-koʻrsatkich", school: "Ogohlantiruvchi", residential: "Axborot-koʻrsatkich"
};

export function signCanvas(type, o = {}) {
  const [c, g] = cnv(256, 256);
  if (SIGNS[type]) return c;
  (DRAW[type] || DRAW.stop)(g, o);
  return c;
}
export function signDataURL(type, o = {}) { return signCanvas(type, o).toDataURL(); }

export function signTexture(type, o = {}) {
  const key = type + JSON.stringify(o);
  if (texCache.has(key)) return texCache.get(key);
  const t = new THREE.CanvasTexture(signCanvas(type, o));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  texCache.set(key, t);
  // rasmiy raqam bilan berilgan belgi (masalan "2.6") ilovadagi SVG chizmadan olinadi
  if (SIGNS[type]) { const im = new Image(); im.onload = () => { const c = t.image, g = c.getContext("2d"), k = 256 / Math.max(im.width, im.height); g.clearRect(0, 0, 256, 256); g.drawImage(im, (256 - im.width * k) / 2, (256 - im.height * k) / 2, im.width * k, im.height * k); t.needsUpdate = true; }; im.src = signURI(type, o.arg).replace(/viewBox%3D%220%200%20([\d.]+)%20([\d.]+)%22/, (m, w, h) => `width%3D%22${w * 4}%22%20height%3D%22${h * 4}%22%20${m}`); }
  return t;
}

function noiseTex(base, amp, size = 256, rep = 1, extra) {
  const [c, g] = cnv(size, size);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const im = g.getImageData(0, 0, size, size);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amp;
    im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
  if (extra) extra(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(rep, rep);
  return t;
}

export function surfaceTextures() {
  if (texCache.has("__surf")) return texCache.get("__surf");
  const asphalt = noiseTex("#3a3d42", 26, 256);
  const sidewalk = noiseTex("#a9a59c", 14, 256, 1, (g, s) => { g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 2; for (let i = 0; i <= s; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); } });
  const grass = noiseTex("#5d8a3c", 34, 256);
  const r = { asphalt, sidewalk, grass };
  texCache.set("__surf", r);
  return r;
}
