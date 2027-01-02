// Vice City Miami Atmosphere Engine:
// Custom GLSL Sky Dome, Dynamic Presets (Vice Golden Hour, Blazing Miami Noon,
// Neon Night, 5-Min Miami Sunshower), Heat Shimmer, Humidity Motes, & Water Shader.
import * as THREE from 'three';

export const WEATHER_PRESETS = {
  morning: {
    id: 'morning',
    name: 'Miami Morning',
    icon: '🌅',
    defaultHour: 8.5,
    tempF: 79,
    humidity: 76,
    heatIndexF: 82,
    sunPos: new THREE.Vector3(195, 96, 118),
    sunColor: 0xffd8a8,
    sunIntensity: 3.05,
    hemiSky: 0xa2cef8,
    hemiGround: 0x9c8b78,
    hemiIntensity: 0.84,
    ambientColor: 0xdfeeff,
    ambientIntensity: 0.20,
    fogColor: 0xd9e8f2,
    fogDensity: 0.0018,
    skyTop: new THREE.Color(0x165aa8),
    skyMid: new THREE.Color(0x5fa8e0),
    skyHorizon: new THREE.Color(0xffe1b8),
    sunDiscColor: new THREE.Color(0xfff2cc),
    cloudColor: new THREE.Color(0xfff1dc),
    cloudOpacity: 0.56,
    starsOpacity: 0.0,
    neonGlow: 0.25,
    lampGlow: 0.08,
    heatShimmer: 0.22,
    rainAmount: 0.0,
    wetness: 0.08,
    bloomStrength: 0.11,
    waterDeep: new THREE.Color(0x102d34),
    waterShallow: new THREE.Color(0x3f614a),
    waterSunTint: new THREE.Color(0xffe3b3),
  },
  sunset: {
    id: 'sunset',
    name: 'Vice Golden Hour',
    icon: '🌴',
    defaultHour: 17.75,
    tempF: 89,
    humidity: 78,
    heatIndexF: 101,
    sunPos: new THREE.Vector3(-195, 92, -135),
    sunColor: 0xffb878,
    sunIntensity: 3.15,
    hemiSky: 0x9bbbe4,
    hemiGround: 0x9e7d68,
    hemiIntensity: 0.78,
    ambientColor: 0xffe0c4,
    ambientIntensity: 0.16,
    fogColor: 0xe6ac92,
    fogDensity: 0.0021,
    skyTop: new THREE.Color(0x254879),
    skyMid: new THREE.Color(0xad90a2),
    skyHorizon: new THREE.Color(0xffb77a),
    sunDiscColor: new THREE.Color(0xffe194),
    cloudColor: new THREE.Color(0xffc8a5),
    cloudOpacity: 0.83,
    starsOpacity: 0,
    neonGlow: 0.43,
    lampGlow: 0.85,
    heatShimmer: 0.55,
    rainAmount: 0.0,
    wetness: 0.12,
    bloomStrength: 0.14,
    waterDeep: new THREE.Color(0x10282a),
    waterShallow: new THREE.Color(0x385039),
    waterSunTint: new THREE.Color(0xff9a62),
  },
  noon: {
    id: 'noon',
    name: 'Blazing 2PM Heat',
    icon: '☀️',
    defaultHour: 13.75,
    tempF: 94,
    humidity: 84,
    heatIndexF: 110,
    sunPos: new THREE.Vector3(95, 225, 78),
    sunColor: 0xfff5da,
    sunIntensity: 3.35,
    hemiSky: 0x9dcaf8,
    hemiGround: 0x968a76,
    hemiIntensity: 0.86,
    ambientColor: 0x6b8cae,
    ambientIntensity: 0.22,
    fogColor: 0xc8e4f0,
    fogDensity: 0.0017,
    skyTop: new THREE.Color(0x0c63b8),
    skyMid: new THREE.Color(0x3ca3e6),
    skyHorizon: new THREE.Color(0xdaf0f8),
    sunDiscColor: new THREE.Color(0xffffff),
    cloudColor: new THREE.Color(0xffffff),
    cloudOpacity: 0.52,
    starsOpacity: 0.0,
    neonGlow: 0.3,
    lampGlow: 0.0,
    heatShimmer: 0.85,
    rainAmount: 0.0,
    wetness: 0.0,
    bloomStrength: 0.10,
    waterDeep: new THREE.Color(0x122f32),
    waterShallow: new THREE.Color(0x486346),
    waterSunTint: new THREE.Color(0xfffbeb),
  },
  night: {
    id: 'night',
    name: 'Night Classes',
    icon: '🌙',
    defaultHour: 20.35,
    tempF: 81,
    humidity: 86,
    heatIndexF: 87,
    sunPos: new THREE.Vector3(160, 140, -180),
    sunColor: 0x8fb8ff,
    sunIntensity: 0.85,
    hemiSky: 0x596595,
    hemiGround: 0x493e50,
    hemiIntensity: 0.68,
    ambientColor: 0x251a4a,
    ambientIntensity: 0.42,
    fogColor: 0x161032,
    fogDensity: 0.0028,
    skyTop: new THREE.Color(0x06071a),
    skyMid: new THREE.Color(0x1b1242),
    skyHorizon: new THREE.Color(0x6b1d5c),
    sunDiscColor: new THREE.Color(0xdbeafe),
    cloudColor: new THREE.Color(0x4c245e),
    cloudOpacity: 0.25,
    starsOpacity: 1.0,
    neonGlow: 2.5,
    lampGlow: 2.2,
    heatShimmer: 0.08,
    rainAmount: 0.0,
    wetness: 0.25,
    bloomStrength: 0.54,
    waterDeep: new THREE.Color(0x060e15),
    waterShallow: new THREE.Color(0x172a27),
    waterSunTint: new THREE.Color(0xf472b6),
  },
  sunshower: {
    id: 'sunshower',
    name: 'Miami Sunshower',
    icon: '🌦️',
    defaultHour: 15.65,
    tempF: 86,
    humidity: 96,
    heatIndexF: 103,
    sunPos: new THREE.Vector3(-160, 115, 110),
    sunColor: 0xffd28e,
    sunIntensity: 2.05,
    hemiSky: 0x8ea9c4,
    hemiGround: 0x2e453b,
    hemiIntensity: 0.84,
    ambientColor: 0x4b5c70,
    ambientIntensity: 0.34,
    fogColor: 0x8fa8bc,
    fogDensity: 0.0036,
    skyTop: new THREE.Color(0x283e5e),
    skyMid: new THREE.Color(0x5e7b99),
    skyHorizon: new THREE.Color(0xd4b698),
    sunDiscColor: new THREE.Color(0xfff0c2),
    cloudColor: new THREE.Color(0x708094),
    cloudOpacity: 0.78,
    starsOpacity: 0.0,
    neonGlow: 1.1,
    lampGlow: 0.75,
    heatShimmer: 0.3,
    rainAmount: 1.0,
    wetness: 0.85,
    bloomStrength: 0.18,
    waterDeep: new THREE.Color(0x0b1e23),
    waterShallow: new THREE.Color(0x2b403c),
    waterSunTint: new THREE.Color(0xffdfa8),
  },
  cold_front: {
    id: 'cold_front',
    name: 'Miami Cold Front',
    icon: '🥶',
    defaultHour: 10.25,
    tempF: 54,
    humidity: 42,
    heatIndexF: 52,
    sunPos: new THREE.Vector3(-135, 138, 165),
    sunColor: 0xfff8ee,
    sunIntensity: 3.15,
    hemiSky: 0x9ecbff,
    hemiGround: 0x8d887d,
    hemiIntensity: 0.88,
    ambientColor: 0xbfdcf7,
    ambientIntensity: 0.24,
    fogColor: 0xcbe5f8,
    fogDensity: 0.00115,
    skyTop: new THREE.Color(0x09479e),
    skyMid: new THREE.Color(0x4796e2),
    skyHorizon: new THREE.Color(0xe1f2ff),
    sunDiscColor: new THREE.Color(0xffffff),
    cloudColor: new THREE.Color(0xf8fbff),
    cloudOpacity: 0.16,
    starsOpacity: 0.0,
    neonGlow: 0.28,
    lampGlow: 0.0,
    heatShimmer: 0.0,
    rainAmount: 0.0,
    wetness: 0.0,
    bloomStrength: 0.08,
    waterDeep: new THREE.Color(0x0d2b3b),
    waterShallow: new THREE.Color(0x2d5e66),
    waterSunTint: new THREE.Color(0xf0f9ff),
  },
};

export const PRESET_ORDER = ['morning', 'noon', 'sunset', 'night', 'sunshower', 'cold_front'];

export function formatClockTime(hours) {
  const wrapped = ((hours % 24) + 24) % 24;
  const h24 = Math.floor(wrapped);
  const mins = Math.floor((wrapped - h24) * 60);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getTimePeriodLabel(hours) {
  if (hours < 7.5) return 'Early Dawn';
  if (hours < 11.2) return 'Morning';
  if (hours < 15.2) return 'Midday';
  if (hours < 17.0) return 'Afternoon';
  if (hours < 18.85) return 'Golden Hour';
  if (hours < 19.8) return 'Miami Dusk';
  return 'Night Classes';
}

export function createWaterMaterial(isPool = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.7, 0.25, -0.5).normalize() },
      uDeepColor: { value: new THREE.Color(isPool ? 0x0284c7 : 0x10282a) },
      uShallowColor: { value: new THREE.Color(isPool ? 0x22d3ee : 0x385039) },
      uHorizon: { value: new THREE.Color() },
      uSky: { value: new THREE.Color() },
      uSunTint: { value: new THREE.Color(0xff9a62) },
      uIsPool: { value: isPool ? 1.0 : 0.0 },
      uNightGlow: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uIsPool;
      void main() {
        vUv = uv;
        vec3 pos = position;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        float w1 = sin(wp.x * 0.45 + uTime * 2.1) * 0.04;
        float w2 = cos(wp.z * 0.52 - uTime * 1.7) * 0.04;
        wp.y += (w1 + w2) * mix(0.32, 0.25, uIsPool);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunTint;
      uniform vec3 uSky, uHorizon;
      uniform float uIsPool;
      uniform float uNightGlow;

      float lakeHash(vec2 p) {
        vec3 v=fract(p.xyx * vec3(.1031,.11369,.13787));
        v+=dot(v,v.yzx+19.19);
        return fract((v.x+v.y)*v.z);
      }
      float lakeNoise(vec2 p) {
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.0-2.0*u);
        return mix(mix(lakeHash(i),lakeHash(i+vec2(1,0)),u.x),
                   mix(lakeHash(i+vec2(0,1)),lakeHash(i+vec2(1)),u.x),u.y);
      }
      void main() {
        vec2 p = vWorldPos.xz * (uIsPool > 0.5 ? 0.55 : 0.28);
        float n1 = sin(p.x * 2.4 + uTime * 1.8) * cos(p.y * 2.1 - uTime * 1.4);
        float n2 = sin((p.x + p.y) * 3.8 - uTime * 2.5) * 0.5;
        float ripple = n1 * 0.5 + n2 * 0.5;

        vec3 normal = normalize(vec3(ripple * 0.16, 1.0, (n1 - n2) * 0.16));
        if (uIsPool < 0.5) {
          // Crosswind wrinkles break up the large, regular swell.
          vec2 flow=vWorldPos.xz+vec2(0.13,-0.21)*uTime;
          float gust = lakeNoise(flow*.54);
          float chop = lakeNoise(flow*vec2(2.8,11.0)+gust*3.0);
          float cross = lakeNoise((flow.yx+vec2(uTime*.19,0.0))*vec2(3.0,6.5)-gust);
          normal = normalize(vec3(.102*(cross-.5),1.0,.13*(chop-.5)+.05*(gust-.5)));
          ripple=gust-.5;
        }
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

        // Distance from the bank or pool coping
        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        vec3 baseCol = mix(uDeepColor, uShallowColor, clamp(0.45 + ripple * 0.25 + (1.0 - smoothstep(0.0, 0.18, edge)) * 0.35, 0.0, 1.0));

        if (uIsPool > 0.5) {
          float lane = abs(fract(vUv.y * 6.0) - 0.5);
          if (lane < 0.035 && vUv.x > 0.08 && vUv.x < 0.92) {
            baseCol = mix(baseCol, vec3(0.02, 0.16, 0.30), 0.72);
          }
          // Dual-layer dancing turquoise sunlight caustic web across the Aquatic Center pool floor!
          vec2 cp1 = p * 2.1 + vec2(uTime * 0.42, -uTime * 0.31);
          vec2 cp2 = p * 2.85 + vec2(-uTime * 0.36, uTime * 0.48);
          float wA = sin(cp1.x * 2.3 + sin(cp1.y * 1.9 + uTime * 0.8)) * cos(cp1.y * 2.1 - cos(cp1.x * 1.7));
          float wB = sin(cp2.x * 2.6 - cos(cp2.y * 2.2 - uTime * 0.9)) * cos(cp2.y * 2.4 + sin(cp2.x * 2.0));
          float web1 = pow(clamp(1.0 - abs(wA), 0.0, 1.0), 4.0);
          float web2 = pow(clamp(1.0 - abs(wB), 0.0, 1.0), 4.5);
          float caustic = clamp(web1 * 0.65 + web2 * 0.75 + web1 * web2 * 0.9, 0.0, 1.25);
          // Subtle tile-grid depth beneath the shimmering caustics + bright white coping edge sparkle
          float tileLine = smoothstep(0.92, 1.0, max(abs(sin(p.x * 9.5)), abs(sin(p.y * 9.5))));
          baseCol *= 1.0 - tileLine * 0.08;
          baseCol += mix(vec3(0.16, 0.42, 0.48), vec3(0.55, 0.88, 0.95), caustic * 0.65) * caustic * 0.62;
          // Underwater Aquatic Center LED pool lights glow electric turquoise after dusk!
          baseCol += vec3(0.06, 0.48, 0.64) * uNightGlow * (0.65 + 0.35 * caustic);
          float edgeFoam = (1.0 - smoothstep(0.0, 0.038, edge)) * (0.45 + 0.55 * sin(p.x * 7.0 + p.y * 7.0 + uTime * 2.6));
          baseCol = mix(baseCol, vec3(0.82, 0.96, 1.0), clamp(edgeFoam * 0.42, 0.0, 0.45));
        } else {
          float bank = 1.0 - smoothstep(0.0,0.135,edge + ripple * 0.022);
          float silt = sin(p.x*0.54 + sin(p.y*1.1)) * cos(p.y*0.8 + ripple);
          baseCol = mix(uDeepColor,uShallowColor,0.14 + silt*0.09 + bank*0.48);
          baseCol *= 0.65 + 0.35*smoothstep(0.0,0.034,edge);
        }

        // Specular Vice City sun glints
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(normal, halfVec), 0.0), 64.0);
        vec3 reflected = reflect(-viewDir, normal);
        vec3 sky = mix(uHorizon, uSky, smoothstep(0.0, 0.48, reflected.y));
        vec3 col = mix(baseCol, sky, 0.045 + 0.89 * fresnel) + uSunTint * spec * 2.1;

        if (uIsPool < 0.5) {
          float glint = pow(max(dot(normal,halfVec),0.0),290.0);
          float skyGap=smoothstep(-.04,.30, reflected.y + .07*ripple);
          vec3 reflection = mix(baseCol*.39,sky*vec3(.18,.28,.27),skyGap);
          reflection += uSunTint*.016*smoothstep(.06,.19,reflected.y)*(1.0-skyGap);
          col = mix(baseCol,reflection,0.095+0.45*fresnel) + uSunTint * glint * 0.46;
        }
        gl_FragColor = vec4(col, uIsPool > 0.5 ? 0.88 : 0.99);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
  });
}

export class MiamiAtmosphere {
  constructor(scene, { isMobile = false } = {}) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.currentId = 'sunset';
    this.timeHours = 17.75;
    this.weatherOverlay = 'clear'; // 'clear' | 'sunshower' | 'cold_front'
    this.autoFlow = false;
    this.nightFactor = 0;
    this.waterMaterials = [];
    this.neonMaterials = [];
    this.lampMaterials = [];
    this.lampLights = [];
    this.windowMaterials = [];
    this.roadMaterials = [];
    this.rainWetness = { value: 0 };
    this.cloudShadowStrength = { value: 0.18 };
    this.rainbowTimer = 0;
    this.rainbowDuration = 110;
    this.rainbowUniforms = { uOpacity: { value: 0 } };
    this._livePreset = null;
    this._lastReflectBucket = '';

    this._buildLights();
    this._buildSkyDome();
    this._buildRainbow();
    this._buildHeatShimmer();
    this._buildHumidityMotes();
    this._buildRain();
    this.applyPreset('sunset');
  }

  _buildLights() {
    this.sunLight = new THREE.DirectionalLight(0xffbd83, 2.9);
    this.sunLight.castShadow = true;
    const shadowRes = this.isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.width = shadowRes;
    this.sunLight.shadow.mapSize.height = shadowRes;
    this.sunLight.shadow.camera.near = 15;
    this.sunLight.shadow.camera.far = 520;
    const d = this.isMobile ? 95 : 135;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00012;
    this.sunLight.shadow.radius = 1.6;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Warm Vice City opposite-side rim / bounce light for sculpted 3D depth on trees, buildings & characters!
    this.rimLight = new THREE.DirectionalLight(0xacc4e4, 0.75);
    this.rimLight.position.set(160, 85, 140);
    this.scene.add(this.rimLight);

    this.hemiLight = new THREE.HemisphereLight(0xacc4e4, 0xb38d76, 1.05);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xffe5cf, 0.55);
    this.scene.add(this.ambientLight);

    this.scene.fog = new THREE.FogExp2(0xe8ad93, 0.0024);
  }

  _buildSkyDome() {
    const skyGeo = new THREE.SphereGeometry(this.isMobile ? 760 : 1200, 28, 18);
    this.skyUniforms = {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x254879) },
      uMidColor: { value: new THREE.Color(0x849bc2) },
      uHorizonColor: { value: new THREE.Color(0xffbf86) },
      uSunDir: { value: new THREE.Vector3(-0.7, 0.25, -0.5).normalize() },
      uSunColor: { value: new THREE.Color(0xffe194) },
      uCloudColor: { value: new THREE.Color(0xffc8a5) },
      uCloudOpacity: { value: 0.48 },
      uStarsOpacity: { value: 0.25 },
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uCloudColor;
        uniform float uCloudOpacity;
        uniform float uStarsOpacity;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Rich Vice City 3-band tropical gradient
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));

          // Sun disc & humid Mie glow halo
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunAmt, 8.0) * 0.42;
          col += uSunColor * pow(sunAmt, 90.0) * 0.85;
          col += vec3(1.0, 0.98, 0.9) * smoothstep(0.99978, 0.99992, sunAmt) * 3.0;

          // 1. Towering South Florida Horizon Cumulus Banks (iconic Miami afternoon anvil clouds!)
          if (dir.y > 0.005 && dir.y < 0.42) {
            float az = atan(dir.x, dir.z);
            float bankNoise = fbm(vec2(az * 2.4 + uTime * 0.008, dir.y * 3.8));
            float billow = fbm(vec2(az * 6.2 + uTime * 0.014, dir.y * 10.5 - 0.4));
            float towerTop = 0.075 + 0.19 * smoothstep(0.32, 0.78, bankNoise) + 0.075 * billow;
            float baseFade = smoothstep(0.012, 0.052, dir.y);
            float topMask = 1.0 - smoothstep(towerTop - 0.045, towerTop + 0.015, dir.y);
            float towerMask = baseFade * topMask * smoothstep(0.36, 0.62, bankNoise + billow * 0.25);
            // Sunlit cauliflower tops vs soft cool-slate/lavender cloud undersides
            float vertShade = smoothstep(0.03, towerTop, dir.y);
            vec3 towerBase = mix(uMidColor * 0.78, uCloudColor * 0.76, 0.45);
            vec3 towerLit = mix(uCloudColor * 1.12, uSunColor * 1.18, pow(sunAmt, 2.5) * 0.62);
            vec3 towerCol = mix(towerBase, towerLit, 0.35 + 0.65 * vertShade);
            // Silver/coral sun-rim lining on towering cloud edges
            float rim = smoothstep(towerTop - 0.055, towerTop, dir.y) * (0.35 + 0.65 * pow(sunAmt, 3.0));
            towerCol += uSunColor * rim * 0.45;
            col = mix(col, towerCol, towerMask * clamp(uCloudOpacity * 1.05, 0.0, 0.92));
          }

          // 2. Overhead Billowing South Florida Cumulus + High Trade-Wind Cirrus Streaks
          if (dir.y > 0.05) {
            vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.012, uTime * 0.006);
            float n = fbm(cloudUv);
            float towardSun = fbm(cloudUv + uSunDir.xz * 0.085);
            float edgeLight = clamp(0.5 + (n - towardSun) * 4.8, 0.0, 1.0);
            float cloudMask = smoothstep(0.47, 0.76, n) * smoothstep(0.05, 0.25, dir.y);
            vec3 litCloud = mix(uCloudColor, uSunColor, pow(sunAmt, 3.0) * 0.55);
            vec3 shade = mix(uMidColor, uCloudColor, 0.28);
            litCloud = mix(shade, litCloud * 1.22, edgeLight);
            litCloud += uSunColor * pow(sunAmt, 6.0) * (1.0 - cloudMask) * 0.8;
            col = mix(col, litCloud, cloudMask * uCloudOpacity);

            // Delicate wispy upper-altitude trade-wind cirrus catching coral/gold light
            vec2 cirrusUv = dir.xz / (dir.y + 0.28) * vec2(0.85, 2.6) + vec2(uTime * 0.007, -uTime * 0.003);
            float cirrus = smoothstep(0.56, 0.84, fbm(cirrusUv)) * smoothstep(0.14, 0.42, dir.y) * (1.0 - cloudMask);
            vec3 cirrusCol = mix(uCloudColor * 1.15, uSunColor * 1.2, 0.45 + 0.4 * pow(sunAmt, 2.0));
            col = mix(col, cirrusCol, cirrus * uCloudOpacity * 0.34);
          }

          // Night stars
          if (uStarsOpacity > 0.01 && dir.y > 0.12) {
            vec2 starUv = floor(dir.xz / (dir.y + 0.08) * 180.0);
            float s = hash(starUv);
            if (s > 0.994) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + s * 100.0);
              col += vec3(0.9, 0.95, 1.0) * twinkle * uStarsOpacity * smoothstep(0.12, 0.4, dir.y);
            }
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);
  }

  _buildRainbow() {
    // Soft luminous South Florida post-sunshower rainbow arching high over the South Lakes
    const geo = new THREE.RingGeometry(240, 295, 64, 1, 0, Math.PI);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: this.rainbowUniforms,
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vPos;
        uniform float uOpacity;
        void main() {
          float r = length(vPos);
          float t = clamp((r - 240.0) / 55.0, 0.0, 1.0);
          // Smooth 6-band spectral gradient (violet inner -> blue -> cyan -> green -> yellow -> orange -> red outer)
          vec3 col = mix(vec3(0.45, 0.25, 0.85), vec3(0.18, 0.55, 0.98), smoothstep(0.05, 0.24, t));
          col = mix(col, vec3(0.22, 0.85, 0.55), smoothstep(0.24, 0.44, t));
          col = mix(col, vec3(0.98, 0.88, 0.22), smoothstep(0.44, 0.64, t));
          col = mix(col, vec3(0.98, 0.48, 0.16), smoothstep(0.64, 0.80, t));
          col = mix(col, vec3(0.92, 0.20, 0.28), smoothstep(0.80, 0.94, t));
          float bandMask = sin(t * 3.14159265);
          bandMask = pow(max(0.0, bandMask), 1.35);
          float horizonFade = smoothstep(0.0, 48.0, vPos.y);
          float alpha = bandMask * horizonFade * uOpacity * 0.42;
          if (alpha < 0.002) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.rainbowMesh = new THREE.Mesh(geo, mat);
    this.rainbowMesh.position.set(80, -18, 420);
    this.rainbowMesh.rotation.y = -0.18;
    this.rainbowMesh.visible = false;
    this.scene.add(this.rainbowMesh);
  }

  triggerRainbow(seconds = 110) {
    this.rainbowDuration = Math.max(10, seconds);
    this.rainbowTimer = this.rainbowDuration;
    if (this.rainbowMesh) this.rainbowMesh.visible = true;
  }

  _buildHeatShimmer() {
    const count = this.isMobile ? 160 : 420;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Cluster heavily over asphalt lots (west & south) and central campus
      positions[i * 3] = (Math.random() - 0.5) * 880;
      positions[i * 3 + 1] = 0.4 + Math.random() * 2.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 740;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.heatUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0.65 },
      uColor: { value: new THREE.Color(0xffdfa8) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.heatUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          float cycle = fract(uTime * 0.28 + aPhase * 0.16);
          pos.y = 0.3 + cycle * 3.4;
          pos.x += sin(uTime * 2.6 + aPhase + pos.y * 1.4) * 0.45;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = clamp(240.0 / -mvPos.z, 2.0, 26.0);
          vAlpha = sin(cycle * 3.14159) * (1.0 - smoothstep(20.0, 140.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r = length(d * vec2(1.0, 1.9));
          float soft = 1.0 - smoothstep(0.0, 0.5, r);
          gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity * 0.035);
        }
      `,
    });

    this.heatParticles = new THREE.Points(geo, mat);
    this.scene.add(this.heatParticles);
  }

  _buildHumidityMotes() {
    const count = this.isMobile ? 140 : 350;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = 0.5 + Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 32; spriteCanvas.height = 32;
    const sctx = spriteCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    sg.addColorStop(0, 'rgba(255, 250, 230, 1.0)');
    sg.addColorStop(0.45, 'rgba(255, 224, 170, 0.55)');
    sg.addColorStop(1, 'rgba(255, 224, 170, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 32, 32);
    const moteTex = new THREE.CanvasTexture(spriteCanvas);

    this.motesMat = new THREE.PointsMaterial({
      color: 0xffe4b5,
      map: moteTex,
      size: 0.45,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.motes = new THREE.Points(geo, this.motesMat);
    this.scene.add(this.motes);
  }

  _buildRain() {
    const count = this.isMobile ? 650 : 1600;
    const positions = new Float32Array(count * 6); // line segments
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 85;
      const y = Math.random() * 34;
      const z = (Math.random() - 0.5) * 85;
      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + 0.09;
      positions[i * 6 + 4] = y - 0.68;
      positions[i * 6 + 5] = z + 0.06;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geo, this.rainMat);
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  registerWaterMaterial(mat) {
    this.waterMaterials.push(mat);
  }

  registerNeonMaterial(mat) {
    this.neonMaterials.push(mat);
  }

  registerLamp(mat, light = null) {
    if (mat) this.lampMaterials.push(mat);
    if (light) this.lampLights.push(light);
  }

  registerRoadMaterial(mat) {
    this.roadMaterials.push(mat);
  }

  _setReflections(p) {
    this.reflectionPreset = p.id;
    // Rich panoramic South Florida environment reflection map (sky gradient, sunlit cumulus clouds,
    // sun specular glow, campus treeline horizon silhouette, and warm coral-buff plaza ground bounce)
    // so tinted hurricane glass and architectural aluminum catch believable Miami reflections!
    const w = 512, h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0.0, p.skyTop.getStyle());
    gradient.addColorStop(0.28, p.skyMid.getStyle());
    gradient.addColorStop(0.47, p.skyHorizon.getStyle());
    gradient.addColorStop(0.51, p.id === 'night' ? '#171528' : '#4a5748');
    gradient.addColorStop(0.56, p.id === 'night' ? '#1c182c' : '#857c70');
    gradient.addColorStop(1.0, '#' + p.hemiGround.toString(16).padStart(6, '0'));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Sunlit South Florida cumulus cloud puffs in the upper hemisphere
    if (p.cloudOpacity > 0.15) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.82, p.cloudOpacity * 0.92);
      for (let i = 0; i < 18; i++) {
        const cx = ((i * 73 + 41) % w);
        const cy = 44 + ((i * 29) % 58);
        const rx = 28 + (i % 4) * 18;
        const ry = 10 + (i % 3) * 6;
        const cg = ctx.createRadialGradient(cx, cy - ry * 0.25, 2, cx, cy, rx);
        cg.addColorStop(0, p.id === 'noon' ? '#ffffff' : p.cloudColor.getStyle());
        cg.addColorStop(0.65, p.cloudColor.getStyle());
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crisp sun reflection lobe aligned with sunPos azimuth & elevation
    const sunDir = p.sunPos.clone().normalize();
    const uSun = (Math.atan2(sunDir.x, sunDir.z) / (Math.PI * 2) + 0.5) * w;
    const vSun = (0.5 - Math.asin(THREE.MathUtils.clamp(sunDir.y, -1, 1)) / Math.PI) * h;
    const sunGlow = ctx.createRadialGradient(uSun, vSun, 3, uSun, vSun, p.id === 'night' ? 32 : 76);
    sunGlow.addColorStop(0, '#ffffff');
    sunGlow.addColorStop(0.22, p.sunDiscColor.getStyle());
    sunGlow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h * 0.55);

    // Subtle dark palm-tree & low campus skyline silhouette right at the horizon band
    ctx.fillStyle = p.id === 'night' ? '#0e1120' : '#263829';
    for (let x = 0; x < w; x += 6) {
      const hBump = 4 + Math.abs(Math.sin(x * 0.09) * 9 + Math.cos(x * 0.23) * 5);
      ctx.fillRect(x, h * 0.5 - hBump, 6, hBump + 4);
    }

    // Warm sunlit plaza horizontal reflection strip right below horizon
    ctx.fillStyle = p.id === 'night' ? 'rgba(90,65,130,0.22)' : 'rgba(225,212,190,0.34)';
    ctx.fillRect(0, h * 0.54, w, h * 0.14);

    const env = new THREE.CanvasTexture(canvas);
    env.mapping = THREE.EquirectangularReflectionMapping;
    env.colorSpace = THREE.SRGBColorSpace;
    this.reflectionMap?.dispose();
    this.reflectionMap = env;
    this.scene.environment = env;
    this.scene.environmentIntensity = p.id === 'night' ? 0.3 : 0.78;
  }

  getNightFactor() {
    return this.nightFactor || 0;
  }

  getClockText() {
    const time = formatClockTime(this.timeHours);
    let desc = getTimePeriodLabel(this.timeHours);
    if (this.weatherOverlay === 'sunshower') desc = 'Passing rain';
    else if (this.weatherOverlay === 'cold_front') desc = 'Crisp cold front';
    return { time, desc, hours: this.timeHours };
  }

  setAutoFlow(enabled) {
    this.autoFlow = Boolean(enabled);
  }

  clearCustomWeather() {
    this.customWeather = null;
  }

  applyCustomWeather({ source = 'random', name = null, tempF, humidity, heatIndexF = null, windMph = null, cloudCover = null, overlay = 'clear', hours = null } = {}) {
    const prevOverlay = this.weatherOverlay;
    this.weatherOverlay = ['clear', 'sunshower', 'cold_front'].includes(overlay) ? overlay : 'clear';
    if (hours !== null && hours !== undefined && Number.isFinite(Number(hours))) {
      const rawH = Number(hours);
      this.timeHours = rawH < 6.0 ? 23.25 : THREE.MathUtils.clamp(rawH, 6.0, 23.5);
    }
    this.customWeather = {
      source,
      name: name || null,
      tempF: Math.round(Number(tempF ?? 84)),
      humidity: Math.round(THREE.MathUtils.clamp(Number(humidity ?? 72), 25, 100)),
      heatIndexF: Math.round(Number(heatIndexF ?? tempF ?? 84)),
      windMph: windMph !== null && windMph !== undefined ? Math.round(Number(windMph)) : null,
      cloudCover: cloudCover !== null && cloudCover !== undefined ? THREE.MathUtils.clamp(Number(cloudCover), 0, 100) : null,
    };
    if (prevOverlay === 'sunshower' && this.weatherOverlay === 'clear' && this.timeHours >= 7.2 && this.timeHours <= 18.6) {
      this.triggerRainbow(110);
    } else if (this.weatherOverlay !== 'clear') {
      this.rainbowTimer = 0;
    }
    return this._applyComputedTimeState(true);
  }

  rollRandomMiamiWeather() {
    const archetypes = [
      { key: 'morning_breeze', name: 'Breezy Miami Morning', overlay: 'clear', hMin: 7.5, hMax: 10.5, tMin: 74, tMax: 82, humMin: 66, humMax: 80, windMin: 5, windMax: 12, cloudMin: 15, cloudMax: 45, weight: 16 },
      { key: 'midday_sun', name: 'Classic Kendall Sunshine', overlay: 'clear', hMin: 11.25, hMax: 15.0, tMin: 86, tMax: 92, humMin: 68, humMax: 82, windMin: 6, windMax: 13, cloudMin: 18, cloudMax: 48, weight: 18 },
      { key: 'august_heat', name: 'August Heat Advisory', overlay: 'clear', hMin: 13.0, hMax: 16.0, tMin: 93, tMax: 98, humMin: 78, humMax: 88, windMin: 4, windMax: 9, cloudMin: 25, cloudMax: 58, weight: 12 },
      { key: 'sunshower', name: '3:15 PM Tropical Sunshower', overlay: 'sunshower', hMin: 13.75, hMax: 17.25, tMin: 77, tMax: 85, humMin: 90, humMax: 98, windMin: 10, windMax: 19, cloudMin: 75, cloudMax: 98, weight: 15 },
      { key: 'golden_hour', name: 'Vice Pastel Golden Hour', overlay: 'clear', hMin: 17.25, hMax: 18.75, tMin: 81, tMax: 88, humMin: 70, humMax: 82, windMin: 6, windMax: 12, cloudMin: 28, cloudMax: 65, weight: 15 },
      { key: 'balmy_night', name: 'Warm Miami Evening', overlay: 'clear', hMin: 19.75, hMax: 22.5, tMin: 72, tMax: 80, humMin: 75, humMax: 87, windMin: 4, windMax: 10, cloudMin: 10, cloudMax: 40, weight: 10 },
      { key: 'tradewind', name: 'Crisp Tradewind Afternoon', overlay: 'clear', hMin: 12.25, hMax: 16.5, tMin: 78, tMax: 84, humMin: 52, humMax: 66, windMin: 11, windMax: 17, cloudMin: 10, cloudMax: 35, weight: 10 },
      { key: 'cold_front', name: 'Rare Miami Cold Front', overlay: 'cold_front', hMin: 8.75, hMax: 16.25, tMin: 49, tMax: 59, humMin: 36, humMax: 50, windMin: 9, windMax: 16, cloudMin: 5, cloudMax: 22, weight: 12 },
    ];
    const pool = archetypes.filter((a) => a.key !== this._lastRandomKey);
    const totalW = pool.reduce((s, a) => s + a.weight, 0);
    let r = Math.random() * totalW;
    let pick = pool[0];
    for (const a of pool) {
      r -= a.weight;
      if (r <= 0) { pick = a; break; }
    }
    this._lastRandomKey = pick.key;
    const randInt = (lo, hi) => Math.round(lo + Math.random() * (hi - lo));
    const hours = Math.round((pick.hMin + Math.random() * (pick.hMax - pick.hMin)) * 4) / 4;
    const tempF = randInt(pick.tMin, pick.tMax);
    const humidity = randInt(pick.humMin, pick.humMax);
    const windMph = randInt(pick.windMin, pick.windMax);
    const cloudCover = randInt(pick.cloudMin, pick.cloudMax);
    const heatIndexF = pick.overlay === 'cold_front'
      ? tempF - (windMph >= 12 ? 3 : 1)
      : tempF >= 80
        ? Math.round(tempF + Math.max(0, (humidity - 55) * 0.24 + (tempF - 80) * 0.45))
        : tempF;
    return this.applyCustomWeather({
      source: 'random',
      name: pick.name,
      tempF,
      humidity,
      heatIndexF,
      windMph,
      cloudCover,
      overlay: pick.overlay,
      hours,
    });
  }

  setWeatherOverlay(overlay) {
    this.customWeather = null;
    const prevOverlay = this.weatherOverlay;
    this.weatherOverlay = ['clear', 'sunshower', 'cold_front'].includes(overlay) ? overlay : 'clear';
    if (prevOverlay === 'sunshower' && this.weatherOverlay === 'clear' && this.timeHours >= 7.2 && this.timeHours <= 18.6) {
      this.triggerRainbow(110);
    } else if (this.weatherOverlay !== 'clear') {
      this.rainbowTimer = 0;
    }
    return this._applyComputedTimeState();
  }

  setTimeOfDay(hours) {
    this.timeHours = THREE.MathUtils.clamp(Number(hours) || 13.5, 6.0, 23.5);
    return this._applyComputedTimeState();
  }

  _buildInterpolatedState(hours) {
    // 6 smooth Miami sky keyframes across the day (Dawn -> Morning -> Midday -> Sunset -> Dusk -> Night)
    const dusk = {
      ...WEATHER_PRESETS.sunset,
      tempF: 84,
      humidity: 82,
      heatIndexF: 91,
      sunPos: new THREE.Vector3(-220, 22, -145),
      sunColor: 0xff7d54,
      sunIntensity: 1.55,
      hemiSky: 0x6f6ea6,
      hemiGround: 0x5c4758,
      hemiIntensity: 0.72,
      ambientColor: 0x4b336b,
      ambientIntensity: 0.30,
      fogColor: 0x5a3c66,
      fogDensity: 0.0024,
      skyTop: new THREE.Color(0x111842),
      skyMid: new THREE.Color(0x4d346b),
      skyHorizon: new THREE.Color(0xd96862),
      sunDiscColor: new THREE.Color(0xff9f68),
      cloudColor: new THREE.Color(0xc46b7d),
      cloudOpacity: 0.48,
      starsOpacity: 0.36,
      neonGlow: 1.55,
      lampGlow: 1.65,
      heatShimmer: 0.16,
      wetness: 0.18,
      waterDeep: new THREE.Color(0x091620),
      waterShallow: new THREE.Color(0x233835),
      waterSunTint: new THREE.Color(0xf472b6),
    };
    const dawn = {
      ...WEATHER_PRESETS.morning,
      tempF: 75,
      humidity: 82,
      heatIndexF: 77,
      sunPos: new THREE.Vector3(225, 32, 130),
      sunColor: 0xffa672,
      sunIntensity: 1.85,
      hemiSky: 0x7fa2d6,
      hemiGround: 0x7d6864,
      hemiIntensity: 0.74,
      ambientColor: 0x8fa3cf,
      ambientIntensity: 0.24,
      fogColor: 0xd6b0a6,
      fogDensity: 0.0022,
      skyTop: new THREE.Color(0x1c376e),
      skyMid: new THREE.Color(0x7c86b5),
      skyHorizon: new THREE.Color(0xffb48a),
      sunDiscColor: new THREE.Color(0xffd599),
      cloudColor: new THREE.Color(0xffc9ae),
      cloudOpacity: 0.62,
      starsOpacity: 0.18,
      neonGlow: 0.72,
      lampGlow: 0.95,
      heatShimmer: 0.10,
      wetness: 0.16,
    };
    const keyframes = [
      { h: 6.0, p: dawn },
      { h: 8.5, p: WEATHER_PRESETS.morning },
      { h: 13.75, p: WEATHER_PRESETS.noon },
      { h: 17.75, p: WEATHER_PRESETS.sunset },
      { h: 19.1, p: dusk },
      { h: 20.35, p: WEATHER_PRESETS.night },
      { h: 24.0, p: WEATHER_PRESETS.night },
    ];
    let k0 = keyframes[0], k1 = keyframes[keyframes.length - 1];
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (hours >= keyframes[i].h && hours <= keyframes[i + 1].h) {
        k0 = keyframes[i];
        k1 = keyframes[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1.h - k0.h);
    const t = THREE.MathUtils.smoothstep((hours - k0.h) / span, 0, 1);
    const a = k0.p, b = k1.p;
    const lerp = THREE.MathUtils.lerp;
    const lerpHex = (c1, c2, u) => new THREE.Color(c1).lerp(new THREE.Color(c2), u).getHex();
    const lerpCol = (c1, c2, u) => c1.clone().lerp(c2, u);

    const nightFactor = THREE.MathUtils.clamp(
      hours < 7.2 ? (7.2 - hours) / 1.2 : THREE.MathUtils.smoothstep((hours - 18.25) / 1.85, 0, 1),
      0,
      1
    );
    const id = this.weatherOverlay === 'sunshower'
      ? 'sunshower'
      : this.weatherOverlay === 'cold_front'
        ? 'cold_front'
        : hours < 11.2
          ? 'morning'
          : hours < 16.5
            ? 'noon'
            : hours < 19.35
              ? 'sunset'
              : 'night';

    const state = {
      id,
      name: this.weatherOverlay === 'sunshower'
        ? 'Miami Sunshower'
        : this.weatherOverlay === 'cold_front'
          ? 'Miami Cold Front'
          : getTimePeriodLabel(hours) === 'Golden Hour'
            ? 'Vice Golden Hour'
            : getTimePeriodLabel(hours) === 'Night Classes'
              ? 'Night Classes'
              : getTimePeriodLabel(hours) === 'Morning' || getTimePeriodLabel(hours) === 'Early Dawn'
                ? 'Miami Morning'
                : 'Blazing Miami Sun',
      icon: id === 'sunshower' ? '🌦️' : id === 'cold_front' ? '🥶' : id === 'night' ? '🌙' : id === 'morning' ? '🌅' : id === 'sunset' ? '🌴' : '☀️',
      tempF: Math.round(lerp(a.tempF, b.tempF, t)),
      humidity: Math.round(lerp(a.humidity, b.humidity, t)),
      heatIndexF: Math.round(lerp(a.heatIndexF, b.heatIndexF, t)),
      sunPos: a.sunPos.clone().lerp(b.sunPos, t),
      sunColor: lerpHex(a.sunColor, b.sunColor, t),
      sunIntensity: lerp(a.sunIntensity, b.sunIntensity, t),
      hemiSky: lerpHex(a.hemiSky, b.hemiSky, t),
      hemiGround: lerpHex(a.hemiGround, b.hemiGround, t),
      hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
      ambientColor: lerpHex(a.ambientColor, b.ambientColor, t),
      ambientIntensity: lerp(a.ambientIntensity, b.ambientIntensity, t),
      fogColor: lerpHex(a.fogColor, b.fogColor, t),
      fogDensity: lerp(a.fogDensity, b.fogDensity, t),
      skyTop: lerpCol(a.skyTop, b.skyTop, t),
      skyMid: lerpCol(a.skyMid, b.skyMid, t),
      skyHorizon: lerpCol(a.skyHorizon, b.skyHorizon, t),
      sunDiscColor: lerpCol(a.sunDiscColor, b.sunDiscColor, t),
      cloudColor: lerpCol(a.cloudColor, b.cloudColor, t),
      cloudOpacity: lerp(a.cloudOpacity, b.cloudOpacity, t),
      starsOpacity: lerp(a.starsOpacity, b.starsOpacity, t),
      neonGlow: lerp(a.neonGlow, b.neonGlow, t),
      lampGlow: lerp(a.lampGlow, b.lampGlow, t),
      heatShimmer: lerp(a.heatShimmer, b.heatShimmer, t),
      rainAmount: 0.0,
      wetness: lerp(a.wetness, b.wetness, t),
      bloomStrength: lerp(a.bloomStrength, b.bloomStrength, t),
      waterDeep: lerpCol(a.waterDeep, b.waterDeep, t),
      waterShallow: lerpCol(a.waterShallow, b.waterShallow, t),
      waterSunTint: lerpCol(a.waterSunTint, b.waterSunTint, t),
      nightFactor,
    };

    // Weather overlays blend smoothly with ANY time of day!
    if (this.weatherOverlay === 'sunshower') {
      const rain = WEATHER_PRESETS.sunshower;
      state.tempF = Math.max(76, state.tempF - 5);
      state.humidity = 96;
      state.heatIndexF = Math.round(state.tempF + 12 * (1 - nightFactor * 0.5));
      state.sunIntensity *= 0.65;
      state.fogDensity = Math.max(state.fogDensity, rain.fogDensity * (1 - nightFactor * 0.2));
      state.fogColor = lerpHex(state.fogColor, rain.fogColor, 0.55 * (1 - nightFactor * 0.5));
      state.skyTop.lerp(rain.skyTop, 0.45 * (1 - nightFactor * 0.6));
      state.skyMid.lerp(rain.skyMid, 0.55 * (1 - nightFactor * 0.55));
      state.cloudColor.lerp(rain.cloudColor, 0.6);
      state.cloudOpacity = Math.max(state.cloudOpacity, 0.78);
      state.starsOpacity *= 0.12;
      state.rainAmount = 1.0;
      state.wetness = 0.88;
      state.lampGlow = Math.max(state.lampGlow, 0.75);
      state.neonGlow = Math.max(state.neonGlow, 1.15);
    } else if (this.weatherOverlay === 'cold_front') {
      const cf = WEATHER_PRESETS.cold_front;
      state.tempF = Math.round(54 - nightFactor * 6);
      state.humidity = 42;
      state.heatIndexF = state.tempF - 2;
      state.fogDensity = Math.min(state.fogDensity, cf.fogDensity + nightFactor * 0.0008);
      state.cloudOpacity *= 0.35;
      state.heatShimmer = 0.0;
      state.wetness = 0.0;
      if (nightFactor < 0.45) {
        state.skyTop.lerp(cf.skyTop, 0.55);
        state.skyMid.lerp(cf.skyMid, 0.55);
        state.skyHorizon.lerp(cf.skyHorizon, 0.45);
        state.fogColor = lerpHex(state.fogColor, cf.fogColor, 0.55);
      }
    }

    // Apply live Kendall or randomized Miami telemetry overrides cleanly on top of smooth lighting!
    if (this.customWeather) {
      const cw = this.customWeather;
      if (cw.name) state.name = cw.name;
      state.tempF = cw.tempF;
      state.humidity = cw.humidity;
      state.heatIndexF = cw.heatIndexF;
      state.windMph = cw.windMph;
      state.weatherSource = cw.source;
      if (cw.cloudCover !== null && cw.cloudCover !== undefined) {
        const targetCloud = THREE.MathUtils.clamp(0.14 + (cw.cloudCover / 100) * 0.78, 0.14, 0.94);
        state.cloudOpacity = this.weatherOverlay === 'sunshower' ? Math.max(state.cloudOpacity, targetCloud) : targetCloud;
      }
    } else {
      state.weatherSource = 'manual';
    }
    return state;
  }

  _applyComputedTimeState(forceReflect = false) {
    const p = this._buildInterpolatedState(this.timeHours);
    this.currentId = p.id;
    this.preset = p;
    this.nightFactor = p.nightFactor;

    this.sunLight.position.copy(p.sunPos);
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;

    if (this.rimLight) {
      this.rimLight.color.setHex(p.nightFactor > 0.55 ? 0xa18dda : p.id === 'cold_front' ? 0xdbeeff : p.id === 'noon' ? 0xd5ebff : 0xffe2c6);
      this.rimLight.intensity = THREE.MathUtils.lerp(p.id === 'cold_front' ? 0.34 : 0.25, 0.34, p.nightFactor);
    }

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.ambientLight.color.setHex(p.ambientColor);
    this.ambientLight.intensity = p.ambientIntensity;

    this.scene.fog.color.setHex(p.fogColor);
    this.scene.fog.density = p.fogDensity * 0.62;
    this.scene.background = p.skyMid.clone();

    const reflectBucket = `${this.weatherOverlay}_${Math.round(this.timeHours * 2)}`;
    if (forceReflect || this._lastReflectBucket !== reflectBucket) {
      this._lastReflectBucket = reflectBucket;
      this._setReflections(p);
    }

    const sunDir = p.sunPos.clone().normalize();
    const right = new THREE.Vector3().crossVectors(this.sunLight.up, sunDir).normalize();
    this.shadowAxes = [right, new THREE.Vector3().crossVectors(sunDir, right)];
    this.skyUniforms.uTopColor.value.copy(p.skyTop);
    this.skyUniforms.uMidColor.value.copy(p.skyMid);
    this.skyUniforms.uHorizonColor.value.copy(p.skyHorizon);
    this.skyUniforms.uSunDir.value.copy(sunDir);
    this.skyUniforms.uSunColor.value.copy(p.sunDiscColor);
    this.skyUniforms.uCloudColor.value.copy(p.cloudColor);
    this.skyUniforms.uCloudOpacity.value = p.cloudOpacity;
    this.skyUniforms.uStarsOpacity.value = p.starsOpacity;

    this.heatUniforms.uOpacity.value = p.heatShimmer;
    this.heatUniforms.uColor.value.copy(p.sunDiscColor);

    this.motesMat.opacity = THREE.MathUtils.lerp(0.085, 0.11, p.nightFactor);
    this.motesMat.color.setHex(p.nightFactor > 0.6 ? 0x93c5fd : 0xffe4b5);

    this.rainWetness.value = p.rainAmount;
    const baseCloudShad = p.id === 'cold_front' ? 0.08 : p.rainAmount > 0.5 ? 0.34 : p.id === 'noon' ? 0.32 : 0.25;
    this.cloudShadowStrength.value = (1 - p.nightFactor) * baseCloudShad;
    this.rainLines.visible = p.rainAmount > 0.05;
    this.rainMat.opacity = p.rainAmount * 0.23;

    for (const wm of this.waterMaterials) {
      wm.uniforms.uSky.value.copy(p.skyMid);
      wm.uniforms.uHorizon.value.copy(p.skyHorizon);
      wm.uniforms.uSunDir.value.copy(sunDir);
      wm.uniforms.uSunTint.value.copy(p.waterSunTint);
      if (wm.uniforms.uNightGlow) wm.uniforms.uNightGlow.value = p.nightFactor;
      if (wm.uniforms.uIsPool.value < 0.5) {
        wm.uniforms.uDeepColor.value.copy(p.waterDeep);
        wm.uniforms.uShallowColor.value.copy(p.waterShallow);
      }
    }

    for (const mat of this.windowMaterials) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(p.rainAmount > 0.5 ? 0.14 : 0.05, 0.52, p.nightFactor);
    }
    for (const nm of this.neonMaterials) {
      nm.emissiveIntensity = p.neonGlow;
    }
    for (const lm of this.lampMaterials) {
      lm.emissiveIntensity = p.lampGlow;
    }
    for (const ll of this.lampLights) {
      ll.intensity = p.lampGlow * 22;
    }
    for (const rm of this.roadMaterials) {
      rm.roughness = 0.88 - p.wetness * 0.62;
      rm.metalness = p.wetness * 0.25;
    }

    return p;
  }

  applyPreset(presetId) {
    this.customWeather = null;
    const prevId = this.currentId;
    const p = WEATHER_PRESETS[presetId] || WEATHER_PRESETS.sunset;
    if (p.id === 'sunshower') {
      this.weatherOverlay = 'sunshower';
      this.timeHours = p.defaultHour;
    } else if (p.id === 'cold_front') {
      this.weatherOverlay = 'cold_front';
      this.timeHours = p.defaultHour;
    } else {
      this.weatherOverlay = 'clear';
      this.timeHours = p.defaultHour ?? 17.75;
    }
    if (prevId === 'sunshower' && (p.id === 'noon' || p.id === 'sunset' || p.id === 'morning')) {
      this.triggerRainbow(110);
    } else if (p.id === 'night' || p.id === 'sunshower' || p.id === 'cold_front') {
      this.rainbowTimer = 0;
    }
    return this._applyComputedTimeState(true);
  }

  cyclePreset() {
    const idx = PRESET_ORDER.indexOf(this.currentId);
    const nextId = PRESET_ORDER[(idx + 1) % PRESET_ORDER.length];
    return this.applyPreset(nextId);
  }

  update(dt, elapsed, focusPos) {
    this.skyUniforms.uTime.value = elapsed;
    this.heatUniforms.uTime.value = elapsed;

    // Optional Auto-Flow Day Cycle (~1 in-game hour every 24 seconds, looping smoothly 6:00 AM -> 11:30 PM)
    if (this.autoFlow) {
      this.timeHours += dt / 24.0;
      if (this.timeHours >= 23.5) this.timeHours = 6.25;
      this._applyComputedTimeState(false);
    }

    // Keep sky dome, motes, rain & directional shadow frustum centered around player
    if (focusPos) {
      this.skyDome.position.set(focusPos.x, 0, focusPos.z);
      if (this.rainbowMesh) {
        if (this.rainbowTimer > 0) {
          this.rainbowTimer = Math.max(0, this.rainbowTimer - dt);
          const fadeIn = Math.min(1, (this.rainbowDuration - this.rainbowTimer) / 3.5);
          const fadeOut = Math.min(1, this.rainbowTimer / 14.0);
          this.rainbowUniforms.uOpacity.value = fadeIn * fadeOut;
          this.rainbowMesh.visible = true;
          this.rainbowMesh.position.set(focusPos.x + 24, -18, focusPos.z + 360);
        } else {
          this.rainbowUniforms.uOpacity.value = 0;
          this.rainbowMesh.visible = false;
        }
      }

      // Snap in light space so a walking camera doesn't drag the shadow grid.
      const target = this.sunLight.target.position.set(focusPos.x, 0, focusPos.z);
      const texel = 2 * this.sunLight.shadow.camera.right / this.sunLight.shadow.mapSize.x;
      for (const axis of this.shadowAxes) {
        const distance = target.dot(axis);
        target.addScaledVector(axis, Math.round(distance / texel) * texel - distance);
      }
      this.sunLight.position.copy(target).add(this.preset.sunPos);

      this.motes.position.set(
        focusPos.x + Math.sin(elapsed * 0.4) * 1.5,
        0,
        focusPos.z + Math.cos(elapsed * 0.35) * 1.5
      );

      if (this.rainLines.visible) {
        this.rainLines.position.set(focusPos.x, 0, focusPos.z);
        const arr = this.rainLines.geometry.attributes.position.array;
        const speed = 36 * dt;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= speed;
          arr[i + 4] -= speed;
          if (arr[i + 1] < 0) {
            const topY = 30 + Math.random() * 6;
            arr[i + 1] = topY;
            arr[i + 4] = topY - 0.68;
          }
        }
        this.rainLines.geometry.attributes.position.needsUpdate = true;
      }
    }

    for (const wm of this.waterMaterials) {
      wm.uniforms.uTime.value = elapsed;
    }
  }
}
