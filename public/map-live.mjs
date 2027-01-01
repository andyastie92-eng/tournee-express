import {facePlane,frontFacing} from './face-math.mjs';
import { createNpcLife, npcFaces, npcModelKey,npcOccluded } from './npc-life.mjs';
import { cameraObstacles } from './landes-scenery.mjs';
import { createCommunityScenery } from './landes-life.mjs';
import { width, height, drawTerrain } from './map.mjs';
import { drawWaterMask } from './coast.mjs';
import { drawNeighborhoodGround, drawGardenGround } from './map-design.mjs';
import { createScenery, sceneSigns } from './map-3d.mjs';
import { carFaces, courierPaint, carScaleAt } from './courier-car.mjs';
import { carLogoFinish, getCarLogo, paintCarLogo } from './car-logo.mjs';
import { streetMaterials, materialAtlasRows, makeFinishAtlas, makeFinishSwatch } from './street-materials.mjs';
import { createStreetLayout, drawStreetGround } from './street-layout.mjs';
import { drawRoadsideUnder, drawCyclePaths } from './landes-roadside.mjs';
import { makeCityHeightField, paintCinematicGrade } from './cinematic-light.mjs';
import { createGpuTimer } from './render-budget.mjs';
import { meshVertices } from './mesh-data.mjs';

const bounds = { left: -600, top: -600, right: 1520, bottom: 1175 };
const sunDirection = [-.63, .56, .54];
const carShadow = [[[
  { x: -20, y: -10, z: .12 }, { x: 22, y: -10, z: .12 },
  { x: 25, y: 11, z: .12 }, { x: -19, y: 12, z: .12 },
], '#19282d73']];
const signSurface = 16;
const lampSurface = 12;
const carLogoSurface = 13;
const vertexStride = 80;
const near = 18;
const far = 2800;
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const size = Math.hypot(...v); return size ? v.map(value => value / size) : [0, 0, 1]; };
const sunlight = unit(sunDirection);
const smoothstep = (start, end, value) => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

export function cityCamera(angle, focus, zoom, aspect, headingDegrees, lift = 0) {
  const wideHeading = angle ? -78 : -96;
  const streetHeading = headingDegrees ?? (angle ? -42 : -110);
  const turn = ((streetHeading - wideHeading) % 360 + 540) % 360 - 180;
  const heading = (wideHeading + turn * zoom) * Math.PI / 180;
  const x = Math.cos(heading);
  const y = Math.sin(heading);
  const lerp = (from, to) => from + (to - from) * zoom;
  const target = [lerp(width / 2, focus.x), lerp(height / 2, focus.y), lerp(0, 5)];
  const following = headingDegrees !== undefined;
  const distance = lerp(275, following ? 67 : 84);
  const eye = [target[0] - x * distance, target[1] - y * distance, 1390 * ((following ? 27 : 42) / 1390) ** zoom + lift];
  const forward = unit(subtract(target, eye));
  const right = unit(cross([0, 0, 1], forward));
  const up = cross(forward, right);
  const portraitFrame = 1 + (Math.max(1, Math.min(2.4, width / height / aspect)) - 1) * smoothstep(.48, .95, zoom);
  // Keep the car inside the vertical field of view on a short landscape screen.
  const wideFrame = 1 + (Math.min(1, 2.1 / aspect) - 1) * smoothstep(.3, .8, zoom);
  const focalX = 1260 * ((following ? 690 : 620) / 1260) ** zoom * portraitFrame * wideFrame;
  const focalY = focalX * height / width * aspect;
  return {
    eye, right, up, forward, focalX, focalY, focus, zoom,
    project(point, z = point.z ?? 0) {
      const offset = subtract([point.x, point.y, z], eye);
      const depth = dot(forward, offset);
      if (depth < near || depth > far) return { x: 0, y: 0, depth, visible: false };
      return { x: width / 2 + dot(right, offset) * focalX / depth, y: height / 2 - dot(up, offset) * focalY / depth, depth };
    },
    groundAt(screenX, screenY) {
      const across = (screenX - width / 2) / focalX;
      const rising = (height / 2 - screenY) / focalY;
      const ray = forward.map((axis, index) => axis + right[index] * across + up[index] * rising);
      if (ray[2] >= -.035) return null;
      const travel = -eye[2] / ray[2];
      return { x: eye[0] + ray[0] * travel, y: eye[1] + ray[1] * travel };
    },
  };
}

const vertexSource = `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute vec4 aColor;
  attribute vec3 aSurface;
  attribute vec3 aTangent;
  attribute vec4 aAnchor;
  uniform highp vec3 uEye;
  uniform vec3 uRight, uUp, uForward;
  uniform vec2 uFocal, uDepth, uRotation;
  uniform vec3 uOffset;
  uniform float uScale;
  uniform float uCarDepth, uFade;
  uniform vec4 uCarScreen;
  varying mediump float vFade;
  varying mediump vec3 vWorld, vNormal;
  varying mediump vec4 vColor;
  varying mediump float vDistance;
  varying mediump vec3 vSurface;
  varying mediump vec3 vTangent;
  vec2 rotate(vec2 point) {
    return vec2(point.x * uRotation.x - point.y * uRotation.y, point.x * uRotation.y + point.y * uRotation.x);
  }
  void main() {
    vWorld = vec3(rotate(aPosition.xy), aPosition.z) * uScale + uOffset;
    vNormal = vec3(rotate(aNormal.xy), aNormal.z);
    vTangent = vec3(rotate(aTangent.xy), aTangent.z);
    vColor = aColor;
    vSurface = aSurface;
    vec3 delta = vWorld - uEye;
    vDistance = dot(delta, uForward);
    // Un décor entier (maison, arbre) s'estompe s'il se trouve devant la voiture et la recouvre à l'écran.
    vFade = 0.0;
    if (uFade > 0.0 && aAnchor.w > 0.0) {
      vec3 base = vec3(aAnchor.xy, 0.0) - uEye;
      vec3 top = base + vec3(0.0, 0.0, aAnchor.w);
      float baseDepth = max(dot(base, uForward), 1.0);
      float topDepth = max(dot(top, uForward), 1.0);
      vec2 low = vec2(dot(base, uRight) * uFocal.x, dot(base, uUp) * uFocal.y) / baseDepth;
      vec2 high = vec2(dot(top, uRight) * uFocal.x, dot(top, uUp) * uFocal.y) / topDepth;
      vec2 span = high - low;
      vec2 car = uCarScreen.xy - low;
      float along = clamp(dot(car, span) / max(dot(span, span), 0.0001), 0.0, 1.0);
      float gap = length(car - span * along);
      float ahead = uCarDepth - min(baseDepth, topDepth);
      // Plus le décor est proche de la caméra, plus il encombre la vue : marge élargie.
      float reach = aAnchor.z * uFocal.x / min(baseDepth, topDepth) + 0.35 * smoothstep(24.0, 48.0, ahead);
      vFade = uFade * smoothstep(7.0, 26.0, ahead) * (1.0 - smoothstep(reach, reach + 0.08, gap));
    }
    gl_Position = vec4(dot(delta, uRight) * uFocal.x, dot(delta, uUp) * uFocal.y,
      vDistance * uDepth.x + uDepth.y, vDistance);
  }
`;

const materialProperties = Object.values(streetMaterials).map(({ id, roughness, metallic, relief }) =>
  'if (surface < ' + (id + .5) + ') return vec3(' + [roughness, metallic, relief].map(value => value.toFixed(2)).join(', ') + ');'
).join('\n');

const fragmentSource = `
  precision mediump float;
  uniform float uActorOpacity;
  uniform sampler2D uTerrain;
  uniform sampler2D uSigns;
  uniform sampler2D uFinishes;
  uniform sampler2D uWaterMask;
  uniform sampler2D uCarLogo;
  uniform sampler2D uCityHeight;
  uniform vec4 uBounds;
  uniform vec3 uSun;
  uniform highp vec3 uEye;
  uniform float uGround, uDusk, uClose, uWaveTime, uDetail;
  varying mediump float vFade;
  varying mediump vec3 vWorld, vNormal;
  varying mediump vec4 vColor;
  varying mediump float vDistance;
  varying mediump vec3 vSurface;
  varying mediump vec3 vTangent;

  float heightAt(vec2 point) {
    return texture2D(uCityHeight, (point - uBounds.xy) / uBounds.zw).r * 80.0;
  }
  float shadowAt(vec3 point) {
    vec3 ray = uSun / max(uSun.z, 0.1);
    float shade = 0.0;
    for (int i = 0; i < 6; i++) {
      float travel = 2.5 * pow(1.92, float(i));
      vec3 samplePoint = point + ray * travel;
      float above = heightAt(samplePoint.xy) - samplePoint.z;
      shade = max(shade, smoothstep(0.8, 2.5 + travel * 0.035, above));
    }
    return shade;
  }

  vec3 finishProperties(float surface) {
    ${materialProperties}
    return vec3(0.8, 0.0, 0.0);
  }

  vec3 litSurface(vec3 color, float surface) {
    vec3 properties = finishProperties(surface);
    vec2 repeat = vec2(1.0);
    if (surface < 1.5) repeat = vec2(3.0, 2.0);
    vec2 detailUv = fract(vSurface.xy * repeat);
    const float rows = ${materialAtlasRows.toFixed(1)};
    float atlasY = (floor(surface + 0.5) - 1.0 + mix(0.008, 0.992, detailUv.y)) / rows;
    vec4 sampleValue = texture2D(uFinishes, vec2(mix(0.008, 0.992, detailUv.x), atlasY));
    vec3 normal = normalize(vNormal);
    vec3 tangent = normalize(vTangent);
    vec3 bitangent = normalize(cross(tangent, normal));
    vec2 relief = (sampleValue.rg * 2.0 - 1.0) * properties.z;
    normal = normalize(normal + tangent * relief.x + bitangent * relief.y);
    vec3 view = normalize(uEye - vWorld);
    vec3 halfVector = normalize(uSun + view);
    float nDotSun = max(dot(normal, uSun), 0.0);
    float nDotView = max(dot(normal, view), 0.065);
    float nDotHalf = max(dot(normal, halfVector), 0.0);
    float viewDotHalf = max(dot(view, halfVector), 0.0);
    float rough = clamp(properties.x + (sampleValue.a - 0.5) * 0.16, 0.12, 0.99);
    float metallic = properties.y;
    vec3 albedo = pow(color, vec3(2.2)) * (0.82 + sampleValue.a * 0.36);
    vec3 reflectance = mix(vec3(0.04), albedo, metallic);
    vec3 fresnel = reflectance + (1.0 - reflectance) * pow(1.0 - viewDotHalf, 5.0);
    float alpha = rough * rough;
    float alphaSquared = alpha * alpha;
    float spread = nDotHalf * nDotHalf * (alphaSquared - 1.0) + 1.0;
    float distribution = alphaSquared / max(3.14159 * spread * spread, 0.001);
    float k = (rough + 1.0) * (rough + 1.0) * 0.125;
    float smith = nDotView / (nDotView * (1.0 - k) + k) * nDotSun / (nDotSun * (1.0 - k) + k);
    vec3 specular = min(vec3(0.8), distribution * smith * fresnel / max(4.0 * nDotView * nDotSun, 0.02));
    vec3 diffuse = albedo * (1.0 - fresnel) * (1.0 - metallic) * 0.31831;
    vec3 direct = (diffuse + specular) * nDotSun * vec3(2.05, 1.79, 1.46);
    float contact = surface < 1.5 ? mix(0.68, 1.0, smoothstep(0.0, 2.4, vWorld.z)) : 1.0;
    vec3 sky = mix(vec3(0.23, 0.29, 0.31), vec3(0.49, 0.59, 0.65), normal.z * 0.5 + 0.5);
    vec3 ambient = albedo * sky * mix(0.55, 1.0, sampleValue.b) * contact;
    float reflectedSky = reflect(-view, normal).z * 0.5 + 0.5;
    float grazing = pow(1.0 - nDotView, 4.0);
    vec3 reflected = mix(vec3(0.14, 0.19, 0.16), vec3(0.65, 0.79, 0.88), reflectedSky);
    vec3 environment = reflected * (grazing + 0.19) * (1.0 - rough) * 0.38;
    if(surface > 8.5 && surface < 9.5){
      float horizon = smoothstep(-0.2,0.12,reflect(-view,normal).z);
      environment += mix(vec3(0.055,0.074,0.065),vec3(0.31,0.39,0.42),horizon) * (0.25 + grazing*0.36);
      specular *= 0.84;
    }
    if (surface > 5.5 && surface < 7.5) {
      float shop = step(6.5, surface);
      vec3 glass = mix(albedo * 0.53, albedo * 0.57 + vec3(0.19, 0.10, 0.039), shop);
      float reflection = mix(0.43, 0.27, shop) + grazing * 0.28;
      return pow(clamp(mix(glass, reflected, reflection) + direct * 0.16, 0.0, 1.0), vec3(0.4545));
    }
    if (surface > 2.5 && surface < 3.5) {
      ambient += albedo * max(0.0, dot(-normal, uSun)) * vec3(0.17, 0.25, 0.08);
    }
    vec3 energy = ambient + direct + environment * mix(0.35, 1.0, metallic);
    vec3 mapped = energy * (2.1*energy+0.045) / (energy*(2.08*energy+0.49)+0.13);
    return pow(clamp(mapped, 0.0, 1.0), vec3(0.4545));
  }
  vec3 waterLight(vec3 color, vec3 mask) {
    float sea = step(mask.g, mask.r);
    float time = uWaveTime * mix(0.52, 1.0, sea);
    vec2 place = vWorld.xy;
    float swell = sin(dot(place, vec2(0.32, 0.064)) - time);
    float chop = sin(dot(place, vec2(0.21, -0.41)) + time * 1.17 + swell*0.26);
    float ripple = sin(dot(place, vec2(0.71, 0.57)) - time * 0.76 + chop*0.31);
    vec3 normal = normalize(vec3(0.054 * swell + 0.023 * ripple, 0.041 * chop + 0.016 * ripple,
      mix(1.8, 1.0, sea)));
    vec3 view = normalize(uEye - vWorld);
    float grazing = pow(1.0 - max(dot(view, normal), 0.0), 2.5);
    vec3 reflected = mix(vec3(0.47, 0.65, 0.70), vec3(0.77, 0.67, 0.53), uDusk);
    float reflection = (0.035 + grazing * 0.21) * (1.0 - mask.b * 0.38);
    float glint = pow(max(0.0, dot(normalize(view + uSun), normal)), 46.0) * (0.10 + 0.065 * sea);
    float brightness = (swell * 0.39 + chop * 0.35 + ripple * 0.26) * mix(0.028, 0.065, sea);
    float wash = smoothstep(0.48, 0.81, mask.b) * sea * smoothstep(0.66, 0.99, swell + chop * 0.14) * 0.075;
    return mix(color * (1.0 + brightness), reflected, reflection) + vec3(0.92, 0.87, 0.72) * (glint + wash);
  }

  // Tramage ordonné 4x4 : estompe sans tri les décors placés entre la caméra et la voiture.
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    if (vFade > 0.0 && bayer4(gl_FragCoord.xy) < vFade) discard;
    vec2 uv = (vWorld.xy - uBounds.xy) / uBounds.zw;
    vec4 material = uGround > 0.5 ? texture2D(uTerrain, uv) : vColor;
    float sun = max(0.0, dot(normalize(vNormal), uSun));
    float light = uGround > 0.5 ? 1.0 : 0.78 + sun * 0.32;
    vec2 grainCell = mod(floor(vWorld.xy * 6.0 + vec2(vWorld.z * 5.0, vWorld.z * 3.0)), 97.0);
    float grain = fract(sin(dot(grainCell, vec2(7.19, 13.72))) * 283.31);
    float detail = 1.0 - smoothstep(120.0, 360.0, vDistance);
    float surface = vSurface.z;
    if (surface > 0.5 && surface < 1.5) {
      light -= (0.045 + grain * 0.035) * (1.0 - smoothstep(0.05, 2.6, vWorld.z));
    } else if (surface > 1.5 && surface < 2.5) {
      float row = vSurface.y * 7.0;
      float tiles = vSurface.x * 14.0 + mod(floor(row), 2.0) * 0.5;
      float seam = max(1.0 - smoothstep(0.03, 0.24, fract(tiles)), 1.0 - smoothstep(0.04, 0.22, fract(row)));
      light += detail * (0.10 * sin(fract(tiles) * 3.14159) - seam * 0.20);
    } else if (surface == ${lampSurface.toFixed(1)}) {
      light = mix(0.96,1.22,uDusk);
      material.rgb = mix(material.rgb,vec3(1.0,0.83,0.53),uDusk*0.38);
    } else if (surface == ${carLogoSurface.toFixed(1)}) {
      material = texture2D(uCarLogo, vec2(vSurface.x, 1.0 - vSurface.y));
      if (material.a < 0.045) discard;
      light = 0.92 + sun * 0.11;
    } else if (surface > ${signSurface.toFixed(1)} - 0.5) {
      vec4 letters = texture2D(uSigns, vec2(vSurface.x, (surface - ${signSurface.toFixed(1)} + 1.0 - vSurface.y) / 16.0));
      material.rgb = mix(material.rgb, letters.rgb, letters.a);
    }
    vec3 daylight = material.rgb * (light + (grain - 0.5) * detail * (surface == 3.0 ? 0.23 : 0.13));
    float materialDetail = smoothstep(0.18, 0.69, uClose) * (1.0 - smoothstep(230.0, 570.0, vDistance));
    if (uGround < 0.5 && surface > 0.5 && (surface < 11.5 || surface > 13.5 && surface < 15.5) && materialDetail > 0.01) {
      daylight = mix(daylight, litSurface(material.rgb, surface), materialDetail);
    }
    if (uGround > 0.5 && uClose > 0.28 && (vWorld.x < 150.0 || vWorld.y < 125.0 || vWorld.y > 435.0)) {
      vec3 mask = texture2D(uWaterMask, uv).rgb;
      float water = smoothstep(0.48, 0.93, max(mask.r, mask.g));
      float waves = water * smoothstep(0.28, 0.8, uClose) * (1.0 - smoothstep(260.0, 720.0, vDistance));
      if (waves > 0.015) daylight = mix(daylight, waterLight(material.rgb, mask), waves);
    }
    if (uDetail > 0.5 && uClose > 0.35 && vDistance < 680.0 && surface != ${lampSurface.toFixed(1)}) {
      float shade = shadowAt(vWorld + normalize(vNormal) * 0.32);
      float strength = mix(0.16, 0.30, 1.0 - uGround) * smoothstep(0.35, 0.72, uClose);
      daylight *= mix(vec3(1.0), vec3(0.60, 0.73, 0.86), shade * strength * 1.55);
    }
    float luminance = dot(daylight, vec3(0.2126, 0.7152, 0.0722));
    daylight = mix(vec3(luminance), daylight, 0.98);
    daylight = clamp((daylight - 0.5) * 1.065 + 0.5, 0.0, 1.0);
    daylight += vec3(-0.012, 0.004, 0.018) * (1.0 - luminance);
    vec3 evening = daylight * vec3(1.075, 0.965, 0.88) + vec3(0.028, 0.009, 0.0);
    vec3 haze = mix(vec3(0.56, 0.71, 0.81), vec3(0.76, 0.61, 0.47), uDusk);
    float fog = smoothstep(260.0, 1120.0, vDistance) * smoothstep(0.30, 0.94, uClose);
    gl_FragColor = vec4(mix(mix(daylight, evening, uDusk), haze, fog), material.a * uActorOpacity);
  }
`;

function compileProgram(gl) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

function surfaceOf(finish) {
  const signIndex = sceneSigns.indexOf(finish);
  return streetMaterials[finish]?.id ??
    (finish === carLogoFinish ? carLogoSurface : finish === 'lamp' ? lampSurface : signIndex < 0 ? 0 : signSurface + signIndex);
}

function mesh(gl, faces, anchors) {
  // Accepte des faces ou des sommets déjà préparés (prepareLiveCity).
  const vertices = faces instanceof Float32Array ? faces : meshVertices(faces, anchors, surfaceOf, noAnchor);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  return { buffer, count: vertices.length / (vertexStride / 4) };
}

const noAnchor = [0, 0, 0, 0];
// Repère de chaque décor : centre, rayon au sol et hauteur, pour l'estomper d'un seul bloc.
function sceneryAnchors(objects) {
  const anchors = new WeakMap();
  for (const object of objects) {
    const models = [object.faces, object.details ?? [], object.coarse ?? []];
    let top = 0;
    for (const model of models) for (const [points] of model) for (const point of points) top = Math.max(top, point.z ?? 0);
    if (top < 2) continue;
    const { x, y } = object.center;
    let extent = 0;
    if (!object.canopy && !object.footprint) for (const [points] of object.faces) for (const point of points)
      if ((point.z ?? 0) > 1) extent = Math.max(extent, Math.hypot(point.x - x, point.y - y));
    const radius = object.canopy ? object.canopy.radius * .9 : object.footprint
      ? Math.max(...object.footprint.map(point => Math.hypot(point.x - x, point.y - y))) * .62 : Math.max(4, extent * .62);
    const anchor = [x, y, radius, top];
    for (const model of models) for (const face of model) anchors.set(face, anchor);
  }
  return anchors;
}

function bindTexture(gl, unit, source, mipmaps = true) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

function tracePolygon(context, points) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x, point.y);
  context.closePath();
}

function shadowOutline(object) {
  const silhouette = object.faces.filter(([points, color]) => color && points.some(point => point.z > 0))
    .flatMap(([points]) => points.map(({ x, y, z = 0 }) => ({
      x: x - z * sunDirection[0] / sunDirection[2],
      y: y - z * sunDirection[1] / sunDirection[2],
    })))
    .concat(object.footprint)
    .sort((a, b) => a.x - b.x || a.y - b.y);
  function edge(points) {
    const stack = [];
    for (const point of points) {
      while (stack.length > 1) {
        const a = stack.at(-2);
        const b = stack.at(-1);
        if ((b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) > 0) break;
        stack.pop();
      }
      stack.push(point);
    }
    return stack.slice(0, -1);
  }
  return [...edge(silhouette), ...edge(silhouette.reverse())];
}

function makeCanopyShadow() {
  const image = document.createElement('canvas');
  image.width = image.height = 96;
  const context = image.getContext('2d');
  for (let cluster = 0; cluster < 5; cluster += 1) {
    const angle = cluster * 2.4;
    const x = 48 + Math.cos(angle) * 17;
    const y = 48 + Math.sin(angle) * 14;
    const leaf = context.createRadialGradient(x, y, 0, x, y, 26);
    leaf.addColorStop(0, '#21334351');
    leaf.addColorStop(.65, '#1e2c3733');
    leaf.addColorStop(1, '#1e2c3700');
    context.fillStyle = leaf;
    context.fillRect(x - 26, y - 26, 52, 52);
  }
  return image;
}

function bakeShadows(context, objects) {
  const canopy = makeCanopyShadow();
  context.lineJoin = 'round';
  for (const object of objects) {
    const { x, y } = object.center;
    if (object.footprint) {
      tracePolygon(context, shadowOutline(object));
      context.fillStyle = '#17293e47';
      context.strokeStyle = '#18252f20';
      context.lineWidth = 2.6;
      context.stroke();
      context.fill();
      tracePolygon(context, object.footprint);
      context.lineWidth = 2.1;
      context.strokeStyle = '#35382a62';
      context.stroke();
    } else if (object.canopy) {
      const { radius, height: crown } = object.canopy;
      const shadowX = x - crown * sunDirection[0] / sunDirection[2];
      const shadowY = y - crown * sunDirection[1] / sunDirection[2];
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(shadowX, shadowY);
      context.strokeStyle = '#19283548';
      context.lineWidth = radius * .21;
      context.stroke();
      const spread = radius * 1.45;
      context.save();
      context.translate(shadowX, shadowY);
      context.rotate(x * .21);
      context.drawImage(canopy, -spread, -spread, spread * 2, spread * 2);
      context.restore();
    } else {
      if(object.planShadow===false)continue;
      const outline = object.shadow.map(point => ({ x: point.x + 5, y: point.y + 6 }));
      tracePolygon(context, outline);
      context.fillStyle = '#28291d42';
      context.fill();
    }
  }
}

// Sous-bois landais : aiguilles rousses, sable et fougères sous chaque pin, peints une fois dans la texture du sol.
function drawForestFloor(context, scenery) {
  const pines = scenery.filter(object => object.canopy);
  for (const { center: { x, y }, canopy: { radius } } of pines) {
    const reach = radius * 2.8;
    const litter = context.createRadialGradient(x, y, radius * .2, x, y, reach);
    litter.addColorStop(0, '#8f6e4688');
    litter.addColorStop(.55, '#a0875852');
    litter.addColorStop(1, '#a18a5a00');
    context.fillStyle = litter;
    context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }
  for (const { center: { x, y }, canopy: { radius } } of pines) {
    const seed = Math.abs(Math.round(x * 37 + y * 71));
    for (let k = 0; k < 4; k += 1) {
      const angle = seed * .7 + k * 1.9, distance = radius * (.8 + (seed >> k) % 5 * .25);
      context.beginPath();
      context.ellipse(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 1.3 + k % 2, .9 + (seed + k) % 3 * .3, angle, 0, Math.PI * 2);
      context.fillStyle = k % 3 === 0 ? '#c3ab7a40' : '#55703c48';
      context.fill();
    }
  }
}

function terrainImage(scenery, streets, resolution) {
  const source = document.createElement('canvas');
  source.width = resolution;
  source.height = resolution;
  const context = source.getContext('2d');
  context.scale(source.width / (bounds.right - bounds.left), source.height / (bounds.bottom - bounds.top));
  context.translate(-bounds.left, -bounds.top);
  drawTerrain(context, bounds);
  drawForestFloor(context, scenery);
  drawNeighborhoodGround(context);
  for (const [index, object] of scenery.entries()) {
    if (!object.yard) continue;
    const { x, y } = object.center;
    const radius = object.yard;
    const lawn = context.createRadialGradient(x, y, radius * .4, x, y, radius * 1.43);
    lawn.addColorStop(0, index % 3 === 0 ? '#a29c69' : '#798b59');
    lawn.addColorStop(1, '#798b5900');
    context.fillStyle = lawn;
    context.fillRect(x - radius * 1.45, y - radius * 1.45, radius * 2.9, radius * 2.9);
  }
  drawGardenGround(context, scenery);
  const asphalt = context.createPattern(makeFinishSwatch('asphalt', [68, 73, 74]), 'repeat');
  const concrete = context.createPattern(makeFinishSwatch('stone', [176, 167, 149]), 'repeat');
  asphalt.setTransform(new DOMMatrix([.06, 0, 0, .06, 0, 0]));
  concrete.setTransform(new DOMMatrix([.07, 0, 0, .07, 0, 0]));
  drawRoadsideUnder(context, streets);
  drawStreetGround(context, streets, asphalt, concrete);
  drawCyclePaths(context, streets);
  bakeShadows(context, scenery);
  return source;
}

function makeWaterMask() {
  const source = document.createElement('canvas');
  source.width = source.height = 1024;
  const context = source.getContext('2d');
  context.scale(source.width / (bounds.right - bounds.left), source.height / (bounds.bottom - bounds.top));
  context.translate(-bounds.left, -bounds.top);
  drawWaterMask(context, bounds, height);
  return source;
}

function signageTexture(gl) {
  const source = document.createElement('canvas');
  source.width = 256;
  source.height = 512;
  const context = source.getContext('2d');
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '700 22px system-ui';
  context.fillStyle = '#fff0d5';
  sceneSigns.forEach((label, index) => context.fillText(label, 128, (index + .5) * 32, 236));
  bindTexture(gl, 1, source);
}

const roadCell = 150;
const blockSize = 115;

// Préparation de la ville 3D sans WebGL (décor, textures dessinées en 2D, sommets), en petites étapes :
// le jeu peut la faire pendant un moment calme de l'accueil (prepareLiveCity) et rendre la main entre deux étapes.
// createLiveCity termine d'un coup ce qui manque : même ville, mêmes sommets, dans le même ordre.
const stepBudget = 40;
function* cityPreparation(out) {
  let since = performance.now();
  const tired = () => performance.now() - since > stepBudget;
  const rest = () => { since = performance.now(); };
  ({ objects: out.objects, facades: out.facades } = createScenery());
  out.streets = createStreetLayout(out.objects);
  yield; rest();
  out.terrain = terrainImage(out.objects, out.streets, 2048);
  yield; rest();
  out.finishAtlas = makeFinishAtlas();
  yield; rest();
  out.waterMask = makeWaterMask();
  yield; rest();
  out.heightField = makeCityHeightField(out.objects, bounds);
  yield; rest();
  const { objects, streets } = out;
  const cityGroups = new Map();
  for (const object of objects) {
    const gx = Math.floor(object.center.x / blockSize), gy = Math.floor(object.center.y / blockSize), key = gx + ':' + gy;
    if (!cityGroups.has(key)) cityGroups.set(key, { x: (gx + .5) * blockSize, y: (gy + .5) * blockSize, faces: [], coarse: [] });
    cityGroups.get(key).faces.push(...object.faces); cityGroups.get(key).coarse.push(...(object.coarse ?? object.faces));
  }
  const anchors = sceneryAnchors(objects);
  out.city = [];
  for (const { x, y, faces, coarse } of cityGroups.values()) {
    out.city.push({ x, y, model: meshVertices(faces, anchors, surfaceOf, noAnchor), coarse: meshVertices(coarse, anchors, surfaceOf, noAnchor) });
    if (tired()) { yield; rest(); }
  }
  // Routes regroupées par îlot (un appel de dessin par îlot au lieu d'un par tronçon).
  // Ordre d'origine conservé dans chaque îlot ; rayon englobant = au moins les mêmes tronçons visibles.
  const roadCells = new Map();
  for (const feature of streets.features) {
    if (!feature.faces.length) continue;
    const key = Math.floor(feature.center.x / roadCell) + ':' + Math.floor(feature.center.y / roadCell);
    if (!roadCells.has(key)) roadCells.set(key, []);
    roadCells.get(key).push(feature);
  }
  out.roads = [];
  for (const members of roadCells.values()) {
    const center = { x: members.reduce((sum, { center }) => sum + center.x, 0) / members.length,
      y: members.reduce((sum, { center }) => sum + center.y, 0) / members.length };
    const radius = Math.max(...members.map(feature => Math.hypot(feature.center.x - center.x, feature.center.y - center.y) + feature.radius));
    out.roads.push({ center, radius, vertices: meshVertices(members.flatMap(({ faces }) => faces), undefined, surfaceOf, noAnchor) });
    if (tired()) { yield; rest(); }
  }
  const groupedDetails = new Map();
  for (const { center, details } of objects) {
    if (!details?.length) continue;
    const x = Math.floor(center.x / blockSize);
    const y = Math.floor(center.y / blockSize);
    const key = x + ':' + y;
    if (!groupedDetails.has(key)) groupedDetails.set(key, { x: (x + .5) * blockSize, y: (y + .5) * blockSize, faces: [] });
    groupedDetails.get(key).faces.push(...details);
  }
  out.blocks = [];
  for (const { x, y, faces } of groupedDetails.values()) {
    out.blocks.push({ x, y, vertices: meshVertices(faces, anchors, surfaceOf, noAnchor) });
    if (tired()) { yield; rest(); }
  }
  out.ready = true;
}

let preparation = null;
const startPreparation = () => { if (!preparation) { const data = {}; preparation = { data, steps: cityPreparation(data) }; } return preparation; };

// Avance la préparation étape par étape ; `pause()` rend la main au navigateur entre deux étapes.
// Sans effet si la ville est déjà prête ou construite. Renvoie true quand tout est prêt.
export async function prepareLiveCity(pause = () => new Promise(resolve => setTimeout(resolve, 0))) {
  const current = startPreparation();
  while (!current.data.ready) {
    if (preparation !== current) return false;
    if (current.steps.next().done) break;
    await pause();
  }
  return preparation === current && Boolean(current.data.ready);
}

// Termine la préparation (d'un coup si besoin) et la confie à la ville qui se construit ; la suivante repart de zéro.
function takePreparedCity() {
  const { data, steps } = startPreparation();
  while (!data.ready && !steps.next().done);
  preparation = null;
  return data;
}

export function createLiveCity(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, depth: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = compileProgram(gl);
  gl.useProgram(program);
  const uniforms = Object.fromEntries(['Eye', 'Right', 'Up', 'Forward', 'Focal', 'Depth', 'Rotation', 'Offset', 'Scale',
    'Terrain', 'Signs', 'Finishes', 'WaterMask', 'CarLogo', 'CityHeight', 'Bounds', 'Ground', 'Dusk', 'Close', 'Sun', 'WaveTime', 'Detail', 'ActorOpacity', 'CarDepth', 'Fade', 'CarScreen']
    .map(key => [key, gl.getUniformLocation(program, 'u' + key)]));
  const attributes = [['aPosition', 3, 0], ['aNormal', 3, 12], ['aColor', 4, 24], ['aSurface', 3, 40], ['aTangent', 3, 52], ['aAnchor', 4, 64]]
    .map(([key, size, offset]) => [gl.getAttribLocation(program, key), size, offset]);
  for (const [index] of attributes) gl.enableVertexAttribArray(index);
  // Un VAO par maillage évite six vertexAttribPointer par appel de dessin (repli sans l'extension).
  const vaoExt = gl.getExtension('OES_vertex_array_object');
  const stats = { draws: 0, triangles: 0, city: 0, details: 0, roads: 0, npc: 0, effects: 0 };
  const gpuTimer = createGpuTimer(gl);
  let statGroup = 'city', groundValue = -1;
  const forget = model => { if (model?.vao) vaoExt.deleteVertexArrayOES(model.vao); if (model) gl.deleteBuffer(model.buffer); };
  const { objects, facades, streets, terrain, finishAtlas, waterMask, heightField, city: preparedCity, roads: preparedRoads,
    blocks: preparedBlocks } = takePreparedCity();
  bindTexture(gl, 0, terrain);
  signageTexture(gl);
  bindTexture(gl, 2, finishAtlas, false);
  bindTexture(gl, 3, waterMask);
  bindTexture(gl, 5, heightField);
  const logo = getCarLogo();
  const blank = document.createElement('canvas');
  blank.width = blank.height = 1;
  const logoTexture = bindTexture(gl, 4, blank);
  let decalUploaded = false;
  const ground = mesh(gl, [[[
    { x: bounds.left, y: bounds.top }, { x: bounds.right, y: bounds.top },
    { x: bounds.right, y: bounds.bottom }, { x: bounds.left, y: bounds.bottom },
  ], '#ffffff']]);
  const city = preparedCity.map(({ x, y, model, coarse }) => ({ x, y, model: mesh(gl, model), coarse: mesh(gl, coarse) }));
  const obstacles = cameraObstacles(objects);
  const roadModels = preparedRoads.map(({ center, radius, vertices }) => ({ center, radius, model: mesh(gl, vertices) }));
  const blocks = preparedBlocks.map(({ x, y, vertices }) => ({ x, y, model: mesh(gl, vertices) }));
  let communityModel=null,communityLevel=0;
  const carMeshes = new Map();
  const npcLife=createNpcLife({objects,facades}),npcMeshes=new Map();
  const npcDressing=mesh(gl,npcLife.dressing);
  function npcMesh(actor){
    const key=npcModelKey(actor);if(npcMeshes.has(key))return npcMeshes.get(key);
    if(npcMeshes.size>=96){const oldest=npcMeshes.keys().next().value;forget(npcMeshes.get(oldest));npcMeshes.delete(oldest);}
    const model=mesh(gl,npcFaces(actor));npcMeshes.set(key,model);return model;
  }
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(uniforms.Terrain, 0);
  gl.uniform1i(uniforms.Signs, 1);
  gl.uniform1i(uniforms.Finishes, 2);
  gl.uniform1i(uniforms.WaterMask, 3);
  gl.uniform1i(uniforms.CarLogo, 4);
  gl.uniform1i(uniforms.CityHeight, 5);
  gl.uniform3fv(uniforms.Sun, sunlight);
  gl.uniform4f(uniforms.Bounds, bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  gl.uniform2f(uniforms.Depth, (far + near) / (far - near), -2 * far * near / (far - near));

  function draw(model, terrain = false) {
    if (Number(terrain) !== groundValue) { groundValue = Number(terrain); gl.uniform1f(uniforms.Ground, groundValue); }
    if (vaoExt && model.vao) vaoExt.bindVertexArrayOES(model.vao);
    else {
      if (vaoExt) { model.vao = vaoExt.createVertexArrayOES(); vaoExt.bindVertexArrayOES(model.vao); }
      gl.bindBuffer(gl.ARRAY_BUFFER, model.buffer);
      for (const [index, size, offset] of attributes) {
        if (vaoExt) gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index, size, gl.FLOAT, false, vertexStride, offset);
      }
    }
    gl.drawArrays(gl.TRIANGLES, 0, model.count);
    stats.draws += 1; stats.triangles += model.count / 3; stats[statGroup] += 1;
  }

  // Petits nuages de poussière derrière la voiture quand elle roule (décor seulement).
  const puffModel = mesh(gl, (() => {
    const faces = [], ring = z => Array.from({ length: 7 }, (_, i) => ({ x: Math.cos(i / 7 * Math.PI * 2), y: Math.sin(i / 7 * Math.PI * 2), z }));
    const low = ring(.15).map(p => ({ ...p, x: p.x * .8, y: p.y * .8 })), mid = ring(.75), top = { x: 0, y: 0, z: 1.35 };
    for (let i = 0; i < 7; i += 1) {
      const j = (i + 1) % 7;
      faces.push([[low[i], low[j], mid[j], mid[i]], '#d8c7a0'], [[mid[i], mid[j], top], '#efe4c6']);
    }
    return faces;
  })());
  const puffs = [];
  let lastPuff = null;
  function drawDust(car, theta, camera, detail, reduced) {
    const now = performance.now();
    if (reduced || detail === 0 || camera.zoom < .45) { puffs.length = 0; lastPuff = null; return; }
    const rear = { x: car.x - Math.cos(theta) * 5.5, y: car.y - Math.sin(theta) * 5.5 };
    if (lastPuff) {
      const moved = Math.hypot(rear.x - lastPuff.x, rear.y - lastPuff.y), elapsed = now - lastPuff.t;
      if (moved > 2.2 && moved < 40 && elapsed > 45) { puffs.push({ ...rear, t: now, side: puffs.length % 2 ? 1 : -1 }); lastPuff = { ...rear, t: now }; }
      else if (moved >= 40) lastPuff = { ...rear, t: now };
    } else lastPuff = { ...rear, t: now };
    while (puffs.length && (now - puffs[0].t > 650 || puffs.length > 16)) puffs.shift();
    if (!puffs.length) return;
    gl.depthMask(false);
    gl.uniform2f(uniforms.Rotation, 1, 0);
    statGroup = 'effects';
    for (const puff of puffs) {
      const age = (now - puff.t) / 650;
      gl.uniform3f(uniforms.Offset, puff.x + Math.sin(theta) * puff.side * 1.6 * age, puff.y - Math.cos(theta) * puff.side * 1.6 * age, .2 + age * 1.2);
      gl.uniform1f(uniforms.Scale, (1.4 + age * 2.8) * carScaleAt(camera.zoom));
      gl.uniform1f(uniforms.ActorOpacity, .62 * (1 - age) * (1 - age * .5));
      draw(puffModel);
    }
    gl.depthMask(true);
    gl.uniform1f(uniforms.ActorOpacity, 1);
    gl.uniform1f(uniforms.Scale, 1);
  }

  function carModel(color, premium, dusk, trunk) {
    const key = `${color}:${premium}:${dusk}:${Math.round(trunk*16)}`;
    if (!carMeshes.has(key)) {
      const faces = [...carShadow, ...carFaces(color, premium, trunk)];
      if (dusk) faces.splice(1, 0, [[{ x: 18, y: -7, z: .3 }, { x: 53, y: -15, z: .3 },
        { x: 53, y: 15, z: .3 }, { x: 18, y: 7, z: .3 }], '#fff1af55']);
      carMeshes.set(key, mesh(gl, faces));
    }
    return carMeshes.get(key);
  }

  return {
    facades, obstacles, npcLife,
    // Mesures de la dernière image (outil de mesure, sans effet sur le jeu).
    get stats() { return { ...stats, triangles: Math.round(stats.triangles), gpu: gpuTimer.ms }; },
    get gpuTiming() { return gpuTimer.available; },
    setCommunityStage(stage){if(stage===communityLevel)return;communityLevel=stage;forget(communityModel);const faces=createCommunityScenery(stage).flatMap(o=>o.faces);communityModel=faces.length?mesh(gl,faces):null;},
    render(camera, car, color, premium, dusk, orders, trunk = 0, detail = 1, npcOptions = {}) {
      const glow = Math.max(0, Math.min(1, Number(dusk)));
      dusk = glow >= .5;
      if (!decalUploaded && logo.naturalWidth) {
        gl.activeTexture(gl.TEXTURE0 + 4);
        gl.bindTexture(gl.TEXTURE_2D, logoTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, logo);
        gl.generateMipmap(gl.TEXTURE_2D);
        decalUploaded = true;
      }
      for (const key in stats) stats[key] = 0;
      gpuTimer.poll();
      gpuTimer.begin(npcOptions.timing === true);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...[0.59, 0.72, 0.75].map((day, i) => day + ([0.73, 0.56, 0.45][i] - day) * glow), 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(uniforms.Eye, camera.eye);
      gl.uniform3fv(uniforms.Right, camera.right);
      gl.uniform3fv(uniforms.Up, camera.up);
      gl.uniform3fv(uniforms.Forward, camera.forward);
      gl.uniform2f(uniforms.Focal, 2 * camera.focalX / width, 2 * camera.focalY / height);
      gl.uniform1f(uniforms.Dusk, glow);
      gl.uniform1f(uniforms.Close, camera.zoom);
      gl.uniform1f(uniforms.Detail, detail);
      gl.uniform1f(uniforms.WaveTime, npcOptions.reduced?0:(performance.now() / 1000) % (Math.PI * 200));
      gl.uniform3f(uniforms.Offset, 0, 0, 0);
      gl.uniform2f(uniforms.Rotation, 1, 0);
      gl.uniform1f(uniforms.Scale, 1);
      gl.uniform1f(uniforms.ActorOpacity,1);
      // Vue rue : les décors du premier plan laissent voir la voiture et sa rue.
      const carOffset = subtract([car.x, car.y, 3], camera.eye);
      gl.uniform1f(uniforms.CarDepth, dot(camera.forward, carOffset));
      const foregroundFade = .72 * smoothstep(.55, .85, camera.zoom);
      gl.uniform1f(uniforms.Fade, foregroundFade);
      const carOnScreen = camera.project({ x: car.x, y: car.y }, 3);
      gl.uniform4f(uniforms.CarScreen, carOnScreen.visible === false ? 0 : carOnScreen.x / width * 2 - 1,
        carOnScreen.visible === false ? -.6 : 1 - carOnScreen.y / height * 2, canvas.width, canvas.height);
      statGroup = 'city';
      draw(ground, true);
      statGroup = 'roads';
      if (camera.zoom > .42) {
        for (const road of roadModels) {
          if (nearStreet(camera, road)) draw(road.model);
        }
      }
      statGroup = 'city';
      for(const block of city)if(camera.zoom<.4||visibleCityBlock(camera,block))draw(detail===0||camera.zoom<.4||Math.hypot(camera.focus.x-block.x,camera.focus.y-block.y)>220?block.coarse:block.model);
      statGroup = 'details';
      for (const block of blocks) {
        if (camera.zoom>=.37&&Math.hypot(camera.focus.x-block.x,camera.focus.y-block.y)<(detail===0?170:detail===2?330:245))draw(block.model);
      }
      if(communityModel)draw(communityModel);
      draw(npcDressing);
      gl.uniform1f(uniforms.Fade, 0);
      statGroup = 'npc';
      for(const actor of npcLife.frame(camera,car,orders,{...npcOptions,detail})){
        gl.uniform3f(uniforms.Offset,actor.x,actor.y,0);
        gl.uniform2f(uniforms.Rotation,Math.cos(actor.turn),Math.sin(actor.turn));
        gl.uniform1f(uniforms.ActorOpacity,actor.opacity);
        draw(npcMesh(actor));
      }
      gl.uniform1f(uniforms.ActorOpacity,1);
      const theta = (car.angle ?? 0) * Math.PI / 180;
      gl.uniform3f(uniforms.Offset, car.x, car.y, car.hop ?? 0);
      gl.uniform2f(uniforms.Rotation, Math.cos(theta), Math.sin(theta));
      gl.uniform1f(uniforms.Scale, carScaleAt(camera.zoom));
      statGroup = 'effects';
      draw(carModel(color, premium, dusk, trunk));
      drawDust(car, theta, camera, detail, npcOptions.reduced);
      gpuTimer.end();
    },
  };
}

function visibleCityBlock(camera, {x,y}) {
  const points=[];
  for(const dx of [-92,92])for(const dy of [-92,92])for(const z of [0,62]){
    const p=camera.project({x:x+dx,y:y+dy},z);if(p.visible!==false)points.push(p);
  }
  if(!points.length)return Math.hypot(x-camera.eye[0],y-camera.eye[1])<145;
  return !(Math.max(...points.map(p=>p.x)) < -40 || Math.min(...points.map(p=>p.x)) > width+40 ||
    Math.max(...points.map(p=>p.y)) < -40 || Math.min(...points.map(p=>p.y)) > height+40);
}

function nearStreet(camera, { center, radius }) {
  return Math.hypot(camera.focus.x - center.x, camera.focus.y - center.y) < radius + 220;
}

function canvasTerrain(scenery, streets) {
  const resolution = 2048;
  const terrain = terrainImage(scenery, streets, resolution);
  const source = terrain.getContext('2d').getImageData(0, 0, resolution, resolution).data;
  const raster = document.createElement('canvas');
  raster.width = 480;
  raster.height = 300;
  const context = raster.getContext('2d');
  let frame = context.createImageData(raster.width, raster.height);
  const scaleX = resolution / (bounds.right - bounds.left);
  const scaleY = resolution / (bounds.bottom - bounds.top);
  const stride = resolution * 4;
  return (camera,detail=1) => {
    const target=detail===2?640:detail===0?384:480;
    if(raster.width!==target){raster.width=target;raster.height=target*5/8;frame=context.createImageData(raster.width,raster.height);}
    const pixels = frame.data;
    pixels.fill(0);
    // Ground depth is constant within each screen row, so one pair of rays covers the row.
    for (let row = 0; row < raster.height; row += 1) {
      const y = (row + .5) / raster.height * height;
      const left = camera.groundAt(0, y);
      const right = camera.groundAt(width, y);
      if (!left || !right) continue;
      const dx = (right.x - left.x) * scaleX / raster.width;
      const dy = (right.y - left.y) * scaleY / raster.width;
      let tx = (left.x - bounds.left) * scaleX + dx * .5;
      let ty = (left.y - bounds.top) * scaleY + dy * .5;
      for (let column = 0; column < raster.width; column += 1, tx += dx, ty += dy) {
        if (tx < 0 || ty < 0 || tx >= resolution - 1 || ty >= resolution - 1) continue;
        const ix = Math.floor(tx);
        const iy = Math.floor(ty);
        const u = tx - ix;
        const v = ty - iy;
        const sample = iy * stride + ix * 4;
        const output = (row * raster.width + column) * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          const index = sample + channel;
          const upper = source[index] * (1 - u) + source[index + 4] * u;
          const lower = source[index + stride] * (1 - u) + source[index + stride + 4] * u;
          pixels[output + channel] = upper * (1 - v) + lower * v;
        }
        pixels[output + 3] = 255;
      }
    }
    context.putImageData(frame, 0, 0);
    return raster;
  };
}

function projectedSurfaces(target, model, camera, origin, angle = 0, scale = 1, streetLight = 0, clip = true) {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const project = point => origin
    ? camera.project({ x: origin.x + (point.x * cosine - point.y * sine) * scale,
      y: origin.y + (point.x * sine + point.y * cosine) * scale }, (point.z ?? 0) * scale)
    : camera.project(point);
  const eye=camera.eye&&(origin?[(camera.eye[0]-origin.x)*cosine/scale+(camera.eye[1]-origin.y)*sine/scale,-(camera.eye[0]-origin.x)*sine/scale+(camera.eye[1]-origin.y)*cosine/scale,camera.eye[2]/scale]:camera.eye);
  for (const face of model) {
    const [shape,fill,finish,stack]=face;
    if (!fill) continue;
    const normal=facePlane(face);
    if(eye&&!frontFacing(normal,eye))continue;
    const vertices = shape.map(project);
    if (vertices.some(point => point.visible === false)) continue;
    let area = 0;
    let distance = 0;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
    for (const [i, point] of vertices.entries()) {
      const next = vertices[(i + 1) % vertices.length];
      area += point.x * next.y - next.x * point.y;
      distance += point.depth;
      minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);
      minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);maxZ=Math.max(maxZ,shape[i].z??0);
    }
    if (area <= .02 || clip && (maxX < 0 || minX > width || maxY < 0 || minY > height)) continue;
    const depth = distance / vertices.length;
    const material = streetMaterials[finish];
    const effect = material ? streetLight * (1 - smoothstep(145, 245, depth)) : 0;
    let sun = 0;
    if (effect > .02) {
      const {x:nx,y:ny,z:nz}=normal;
      sun = Math.max(0, dot([nx * cosine - ny * sine, nx * sine + ny * cosine, nz], sunlight));
    }
    // Details sit in front of broad wall faces whose corners span several depth values.
    const buildingDepth = effect > .02 && finish === 'plaster' && vertices.length === 4
      ? Math.max(...vertices.map(point => point.depth)) : depth;
    const paintDepth = stack ? project(stack.reference).depth - stack.layer * .034 : buildingDepth;
    target.push({ vertices, fill, finish, distance: depth, paintDepth, effect, sun, area:area*.5, maxZ, bounds:{minX,maxX,minY,maxY} });
  }
}

function shadeMaterial(context, face, patterns, paintRange) {
  const { vertices, fill, finish, effect, sun } = face;
  const top = Math.min(...vertices.map(({ y }) => y));
  const bottom = Math.max(...vertices.map(({ y }) => y));
  const [red, green, blue] = rgba(fill);
  const color = (shade, tint = 0) => 'rgb(' + [red * shade + tint, green * shade + tint * .56, blue * shade].map(value =>
    Math.round(Math.min(1, Math.max(0, value)) * 255)).join(' ') + ')';
  const light = .65 + .43 * sun;
  if (finish === 'leaves') {
    context.save();context.globalAlpha=effect;
    context.fillStyle=color(.67+.43*sun,.01);context.fill();context.restore();
    return;
  }
  if (finish === 'glass' || finish === 'shop-glass') {
    const window = context.createLinearGradient(vertices[0].x, top, vertices[0].x + (bottom - top) * .34, bottom);
    if (finish === 'shop-glass') {
      window.addColorStop(0, '#718488');
      window.addColorStop(.34, '#657170');
      window.addColorStop(.45, '#7d6550');
      window.addColorStop(1, '#b78041');
    } else {
      window.addColorStop(0, '#7b9ba4');
      window.addColorStop(.54, '#66858e');
      window.addColorStop(.58, '#50646a');
      window.addColorStop(1, '#364849');
    }
    context.save();
    context.globalAlpha = effect;
    context.fillStyle = window;
    context.fill();
    context.restore();
    return;
  }
  const paint = finish === 'car-paint';
  const shading = context.createLinearGradient(0, paint && paintRange ? paintRange.top : top, 0,
    paint && paintRange ? paintRange.bottom : bottom);
  if (paint) {
    shading.addColorStop(0, color(light * 1.14, .067));
    shading.addColorStop(.32, color(light * 1.07, .035));
    shading.addColorStop(.62, color(light * .91, .017));
    shading.addColorStop(1, color(light * .69));
  } else if (finish === 'carbon' || finish === 'rubber') {
    const highlight = finish === 'carbon' ? .058 : .013;
    shading.addColorStop(0, color(light * 1.08, highlight));
    shading.addColorStop(1, color(light * .73));
  } else {
    shading.addColorStop(0, color(light, .037));
    shading.addColorStop(.77, color(light * .98, .025));
    shading.addColorStop(1, color(light * (finish === 'plaster' ? .84 : .94), .014));
  }
  context.save();
  context.globalAlpha = effect;
  context.fillStyle = shading;
  context.fill();
  const texture = patterns.get(finish);
  if (texture && vertices.length === 4) {
    const [right, left, topLeft] = vertices;
    const u = finish === 'plaster' ? 1 / 384 : 1 / 128;
    const v = finish === 'plaster' ? 1 / 256 : 1 / 128;
    context.clip();
    context.transform((right.x - left.x) * u, (right.y - left.y) * u,
      (topLeft.x - left.x) * v, (topLeft.y - left.y) * v, left.x, left.y);
    context.fillStyle = texture;
    context.globalCompositeOperation = 'soft-light';
    context.globalAlpha = effect * (finish === 'tiles' ? .95 : .7);
    context.fillRect(-768, -384, 1536, 768);
  }
  context.restore();
}

function paintProjected(context, items, patterns, paintRange) {
  items.sort((a, b) => b.paintDepth - a.paintDepth);
  for (const face of items) {
    const { vertices, fill, finish, distance, effect } = face;
    if (finish === carLogoFinish) {
      context.save();context.globalAlpha=face.opacity??1;paintCarLogo(context, vertices);context.restore();
      continue;
    }
    context.beginPath();
    context.moveTo(vertices[0].x, vertices[0].y);
    for (const point of vertices.slice(1)) context.lineTo(point.x, point.y);
    context.closePath();
    context.globalAlpha=face.opacity??1;
    context.fillStyle = fill;
    context.fill();
    context.globalAlpha=1;
    if (effect > .02 && face.area > 80) shadeMaterial(context, face, patterns, paintRange);
    if (finish === 'tiles' && effect < .96 && distance < 230) {
      const [a, b, c, d] = vertices;
      context.beginPath();
      for (let row = 0; row < 7; row += 1) {
        const t = row / 7;
        const left = { x: a.x + (d.x - a.x) * t, y: a.y + (d.y - a.y) * t };
        const right = { x: b.x + (c.x - b.x) * t, y: b.y + (c.y - b.y) * t };
        if (row) {
          context.moveTo(left.x, left.y);
          context.lineTo(right.x, right.y);
        }
        for (let column = 1; column < 15; column += 1) {
          const u = (column - (row % 2) * .45) / 15;
          const x = left.x + (right.x - left.x) * u;
          const y = left.y + (right.y - left.y) * u;
          context.moveTo(x, y);
          context.lineTo(x + ((d.x - a.x) * (1 - u) + (c.x - b.x) * u) / 7,
            y + ((d.y - a.y) * (1 - u) + (c.y - b.y) * u) / 7);
        }
      }
      context.globalAlpha = 1 - effect;
      context.strokeStyle = '#4e342c46';
      context.lineWidth = .7;
      context.stroke();
      context.globalAlpha = 1;
    }
    if (sceneSigns.includes(finish) && distance < 310) {
      const [right, left, topLeft] = vertices;
      const across = { x: right.x - left.x, y: right.y - left.y };
      const up = { x: topLeft.x - left.x, y: topLeft.y - left.y };
      context.save();
      context.transform(across.x / 100, across.y / 100, -up.x / 20, -up.y / 20, left.x, left.y);
      context.fillStyle = '#fff0d5';
      context.font = '700 13px system-ui';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(finish, 50, -10, 95);
      context.restore();
    }
  }
}

const garageAngles = { front: .66, side: Math.PI / 2, rear: 2.49 };

export function drawAndyCarPreview(canvas, angle = 'front', configuration = {}) {
  const context = canvas.getContext('2d');
  const yaw = garageAngles[angle] ?? garageAngles.front;
  const orbit = unit([Math.cos(yaw), Math.sin(yaw), .61]);
  const eye = [orbit[0] * 103, orbit[1] * 103, 8 + orbit[2] * 103];
  const forward = orbit.map(value => -value);
  const right = unit(cross([0, 0, 1], forward));
  const up = cross(forward, right);
  const model = carFaces(configuration.color ?? courierPaint, configuration.premium ?? true, configuration.trunk ?? 0);
  const projectUnit = (point, z = point.z ?? 0) => {
    const offset = subtract([point.x, point.y, z], eye);
    const depth = dot(forward, offset);
    return { x: dot(right, offset) / depth, y: -dot(up, offset) / depth, depth };
  };
  const corners = model.flatMap(([face]) => face.map(point => projectUnit(point)));
  const left = Math.min(...corners.map(point => point.x));
  const rightEdge = Math.max(...corners.map(point => point.x));
  const top = Math.min(...corners.map(point => point.y));
  const bottom = Math.max(...corners.map(point => point.y));
  const focal = Math.min(canvas.width * .82 / (rightEdge - left), canvas.height * .79 / (bottom - top));
  const centerX = canvas.width * .5 - focal * (left + rightEdge) * .5;
  const centerY = canvas.height * .475 - focal * (top + bottom) * .5;
  const project = point => {
    const p = projectUnit(point);
    return { x: centerX + p.x * focal, y: centerY + p.y * focal, depth: p.depth };
  };
  context.clearRect(0, 0, canvas.width, canvas.height);
  const floor = project({ x: 0, y: 0, z: 0 });
  context.save();
  context.translate(floor.x, floor.y + 3);
  context.scale(canvas.width * .42, canvas.height * .245);
  const shadow = context.createRadialGradient(0, 0, .08, 0, 0, 1);
  shadow.addColorStop(0, '#080b10f2');
  shadow.addColorStop(.52, '#080b10c9');
  shadow.addColorStop(1, '#080b1000');
  context.fillStyle = shadow;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
  const faces = [];
  projectedSurfaces(faces, model, { project }, null, 0, 1, 1, false);
  paintProjected(context, faces, new Map([['carbon', context.createPattern(makeFinishSwatch('carbon'), 'repeat')]]),
    { top: centerY + top * focal, bottom: centerY + bottom * focal });
}

export function createPerspectiveCity(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return null;
  const { objects, facades } = createScenery();
  const streets = createStreetLayout(objects);
  const obstacles = cameraObstacles(objects);
  const terrain = canvasTerrain(objects, streets);
  const backdrop = document.createElement('canvas');
  const picture = backdrop.getContext('2d', { alpha: false });
  const patterns = new Map(['plaster', 'tiles', 'wood', 'stone', 'carbon','asphalt'].map(name =>
    [name, picture.createPattern(makeFinishSwatch(name), 'repeat')]));
  const npcLife=createNpcLife({objects,facades});
  let previousCamera;
  let previousDusk,previousDetail,extraObjects=[],occluderGrid=new Map();
  return {
    facades, obstacles, npcLife,
    setCommunityStage(stage){extraObjects=createCommunityScenery(stage);previousCamera=undefined;},
    render(camera, car, color, premium, dusk, orders, trunk = 0, detail = 1, npcOptions = {}) {
      dusk = Number(dusk) >= .5;
      const resized = backdrop.width !== canvas.width || backdrop.height !== canvas.height;
      if (resized) {
        backdrop.width = canvas.width;
        backdrop.height = canvas.height;
      }
      if (resized || camera !== previousCamera || dusk !== previousDusk || detail !== previousDetail) {
        picture.setTransform(backdrop.width / width, 0, 0, backdrop.height / height, 0, 0);
        const sky = picture.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, dusk ? '#c49b78' : '#97b9c0');
        sky.addColorStop(1, dusk ? '#d9ae8c' : '#b7c9bf');
        picture.fillStyle = sky;
        picture.fillRect(0, 0, width, height);
        picture.drawImage(terrain(camera,detail), 0, 0, width, height);
        const scenery = [];
        const close = detail===0?0:smoothstep(.18, .69, camera.zoom);
        if (camera.zoom > .42) {
          for (const road of streets.features) {
            if (!nearStreet(camera,road))continue;
            // The software path reuses baked asphalt and shadows; raised paint and kerbs stay sharp.
            projectedSurfaces(scenery,road.dressing,camera);
          }
        }
        for (const object of [...objects,...extraObjects]) {
          const point = camera.project(object.center, 8);
          if (point.visible === false || point.x < -140 || point.x > width + 140 || point.y < -120 || point.y > height + 120) continue;
          const model = point.depth > (detail===2?170:105) ? object.coarse ?? object.faces : object.faces;
          projectedSurfaces(scenery, model, camera, null, 0, 1, close);
          if(object.details&&point.depth<360){
            const full=point.depth<(detail===2?275:detail===0?95:145);
            object.mediumDetails??=object.details.filter(f=>f[2]==='glass'||f[2]==='shop-glass'||sceneSigns.includes(f[2]));
            projectedSurfaces(scenery,full?object.details:object.mediumDetails,camera,null,0,1,close);
          }
        }
        projectedSurfaces(scenery,npcLife.dressing,camera);
        paintProjected(picture, scenery, patterns);
        occluderGrid=new Map();
        for(const face of scenery){
          if(face.maxZ<=.45)continue;
          const b=face.bounds;
          for(let x=Math.max(0,Math.floor(b.minX/96));x<=Math.min(9,Math.floor(b.maxX/96));x++)for(let y=Math.max(0,Math.floor(b.minY/96));y<=Math.min(5,Math.floor(b.maxY/96));y++){
            const key=x+':'+y;if(!occluderGrid.has(key))occluderGrid.set(key,[]);occluderGrid.get(key).push(face);
          }
        }
        previousCamera = camera;
        previousDusk = dusk;previousDetail=detail;
      }
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.drawImage(backdrop, 0, 0);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      const moving = [],regions=[];
      function region(start){const b={minX:width,maxX:0,minY:height,maxY:0};for(let i=start;i<moving.length;i++){const f=moving[i].bounds;for(const key of["minX","minY"])b[key]=Math.min(b[key],f[key]);for(const key of["maxX","maxY"])b[key]=Math.max(b[key],f[key]);}if(b.maxX>b.minX&&b.maxY>b.minY)regions.push(b);}
      for(const actor of npcLife.frame(camera,car,orders,{...npcOptions,detail})){
        if(npcOccluded(actor,camera,obstacles))continue;
        const start=moving.length;
        projectedSurfaces(moving,npcFaces(actor),camera,actor,actor.turn);
        for(let i=start;i<moving.length;i++)moving[i].opacity=actor.opacity;
        region(start);
      }
      const carStart=moving.length;
      const carScale = carScaleAt(camera.zoom);
      projectedSurfaces(moving, [...carShadow, ...carFaces(color, premium,trunk)], camera, car,
        (car.angle ?? 0) * Math.PI / 180, carScale, smoothstep(.18, .69, camera.zoom));
      region(carStart);
      // Repaint only screen regions occupied by moving models. Cached faces in
      // these tiles preserve occlusion by stalls, benches, roofs and trees.
      const covers=new Set();context.save();context.beginPath();
      for(const b of regions){
        context.rect(b.minX-1,b.minY-1,b.maxX-b.minX+2,b.maxY-b.minY+2);
        for(let x=Math.max(0,Math.floor((b.minX-1)/96));x<=Math.min(9,Math.floor((b.maxX+1)/96));x++)for(let y=Math.max(0,Math.floor((b.minY-1)/96));y<=Math.min(5,Math.floor((b.maxY+1)/96));y++)for(const f of occluderGrid.get(x+':'+y)??[])covers.add(f);
      }
      context.clip();
      const roofY = camera.project(car, 19 * carScale).y;
      const floorY = camera.project(car, 0).y;
      const projectedHeight = Math.abs(floorY - roofY);
      paintProjected(context, [...[...covers].filter(f=>regions.some(b=>f.bounds.maxX>=b.minX-1&&f.bounds.minX<=b.maxX+1&&f.bounds.maxY>=b.minY-1&&f.bounds.minY<=b.maxY+1)),...moving], patterns, {
        top: Math.min(roofY, floorY) - projectedHeight * .23,
        bottom: Math.max(roofY, floorY) + projectedHeight * .63,
      });
      context.restore();
      paintCinematicGrade(context,width,height,dusk);
    },
  };
}
