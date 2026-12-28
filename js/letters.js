/* The sentences in words.js, as thousands of letters that lift off the cover and settle into a new shape on each spread. */
import * as T from "../vendor/three.js";
const SET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ.,'?";

export function letters(nodes) {
  const text = {}; for (const k in window.WORDS) text[k] = [...window.WORDS[k].toUpperCase().replace(/\u2019/g, "'")].filter(c => c === " " || SET.includes(c)).join("");
  /* each cell is [x, y, z, angle, yaw]; a space leaves its cell empty */
  const shapes = {};
  { /* fingerprint */
    const c = []; let a = 5, da = 0.1, px = 0, py = 0; while (a < 420) { const r = 0.05 * a / 6.2832, u = Math.cos(a), s = Math.sin(a); let x = r * u * 0.8, y = r * s * (s < 0 ? 1.22 : 1.04); x += 0.09 * Math.sin(y * 3.4 + 0.8) * r; y += 0.1 * Math.cos(x * 4.2) * r - 0.22 * x * x + 0.06; if (x * x / 0.52 + y * y / 0.94 < 1 && Math.sin(x * 9 + y * 4) * Math.sin(y * 13 - x * 5) < 0.86) c.push([x * 1.42, y * 1.42, 0, Math.atan2(y - py, x - px), 0]); da = Math.min(0.3, 0.0245 * da / Math.max(Math.hypot(x - px, y - py), 0.004)); px = x; py = y; a += da; }
    shapes.print = [c, "print", 0.056];
  }
  { /* engraved circles around the moon */
    const c = []; for (let r = 0.82; r < 2.25; r += 0.13) { const n = Math.floor(r * 6.2832 / 0.062); for (let i = 0; i < n; i++) { const a = 1.57 - i / n * 6.2832; c.push([r * Math.cos(a), r * Math.sin(a), 0, a - 1.5708, 0]); } }
    shapes.rings = [c, "print", 0.088];
  }
  { /* a curved wall of ticker lines */
    const c = []; for (let l = 0; l < 14; l++) for (let i = 0; i < 124; i++) { const a = (i / 123 - 0.5) * 1.75; c.push([3.9 * Math.sin(a), 3.7 - l * 0.225, -3.9 * Math.cos(a) + 1.3, 0, -a]); }
    shapes.wall = [c, "book", 0.1];
  }
  { const c = []; for (let y = 1.25; y > -1.05; y -= 0.066) for (let x = -1.25; x < 1.25; x += 0.036) { const e = x * x + y * y - 1; if (e * e * e - x * x * y * y * y < 0) c.push([x, y, 0.25 * Math.max(0, 1 - x * x - y * y), 0, 0]); } shapes.heart = [c, "heart", 0.062]; }
  { const c = []; for (let j = 0; j < 3; j++) for (const A of nodes[j]) for (const B of nodes[j + 1]) { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], n = Math.floor(Math.hypot(dx, dy, dz) / 0.062); for (let i = 4; i < n - 3; i++) { const t = i / n; c.push([A[0] + dx * t, A[1] + dy * t, A[2] + dz * t + 0.06, Math.atan2(dy, dx), 0]); } } shapes.net = [c, "net", 0.08]; }

  const data = {}; let N = 0;
  for (const k in shapes) { const [c, w, size] = shapes[k], d = []; c.forEach((p, i) => { const ch = text[w][i % text[w].length]; if (ch !== " ") d.push([...p, SET.indexOf(ch)]); }); data[k] = { d, size }; N = Math.max(N, d.length); }
  const geo = new T.InstancedBufferGeometry(); geo.instanceCount = N;
  geo.setAttribute("position", new T.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = {}, R = new Float32Array(N); for (let i = 0; i < N; i++) R[i] = Math.random();
  geo.setAttribute("R", new T.InstancedBufferAttribute(R, 1));
  for (const k in data) { const p = new Float32Array(N * 4), e = new Float32Array(N * 2), { d } = data[k]; for (let i = 0; i < N; i++) { const q = d[Math.floor(i * d.length / N)], real = i === 0 || Math.floor(i * d.length / N) !== Math.floor((i - 1) * d.length / N); p.set(q.slice(0, 4), i * 4); e.set([q[4], real ? q[5] : -1], i * 2); } at[k] = [new T.InstancedBufferAttribute(p, 4), new T.InstancedBufferAttribute(e, 2)]; }

  const cv = document.createElement("canvas"); cv.width = 1920; cv.height = 64; const tex = new T.CanvasTexture(cv);
  const paint = () => { const g = cv.getContext("2d"); g.clearRect(0, 0, 1920, 64); g.font = "700 58px 'Anek Latin', sans-serif"; g.fontStretch = "condensed"; g.textAlign = "center"; g.fillStyle = "#fff"; [...SET].forEach((c, i) => g.fillText(c, i * 64 + 32, 52, 62)); tex.needsUpdate = true; };
  paint();
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { tex: { value: tex }, k: { value: 0 }, time: { value: 0 }, intro: { value: 0 }, wave: { value: 0 }, mA: { value: new T.Matrix4() }, mB: { value: new T.Matrix4() }, sA: { value: 0.06 }, sB: { value: 0.06 }, cA: { value: new T.Color() }, cB: { value: new T.Color() }, hot: { value: new T.Color() }, ro: { value: new T.Vector3() }, rd: { value: new T.Vector3(0, 0, -1) }, oA: { value: 1 }, oB: { value: 1 } },
    vertexShader: `attribute vec4 A,B;attribute vec2 a2,b2;attribute float R;uniform mat4 mA,mB;uniform float k,time,intro,wave,sA,sB,oA,oB;uniform vec3 cA,cB,ro,rd;varying vec2 u;varying float ch,al,heat;varying vec3 col;
    vec3 place(vec4 p,vec2 e,float s,float spin,mat4 m){float c=cos(p.w+spin),n=sin(p.w+spin);vec2 q=position.xy*s*step(0.,e.y);q=mat2(c,n,-n,c)*q;float y=cos(e.x),z=sin(e.x);vec3 o=vec3(q.x*y,q.y,-q.x*z);return (m*vec4(p.xyz+o,1.)).xyz;}
    void main(){float t=smoothstep(0.,1.,clamp(k*1.7-R*.7,0.,1.));float mid=4.*t*(1.-t);
    float inn=1.-smoothstep(0.,1.,clamp(intro*1.8-R*.8,0.,1.));
    vec3 a=place(A,a2,sA*(1.+mid*.9),mid*6.*(R-.5)+inn*5.,mA),b=place(B,b2,sB*(1.+mid*.9),mid*6.*(R-.5),mB);vec3 p=mix(a,b,t);
    float w=R*40.+time*.35;p+=mid*vec3(sin(w+p.y*1.6)*1.1,.55+R*1.5,cos(w*1.3+p.x)*.9);p+=inn*vec3(sin(R*91.)*4.,2.+cos(R*57.)*2.,2.*sin(R*33.));
    float d=length(cross(p-ro,rd));float n=exp(-d*d*9.);p+=normalize(p-ro-rd*dot(p-ro,rd)+.0001)*n*.13;
    heat=clamp(n*1.3+wave*exp(-pow(p.x+3.5-mod(time*1.6,8.),2.)*6.),0.,1.);
    col=mix(cA,cB,t);al=mix(oA,oB,t)*(1.-inn);ch=t<.5?a2.y:b2.y;u=position.xy+.5;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D tex;uniform vec3 hot;varying vec2 u;varying float ch,al,heat;varying vec3 col;void main(){if(ch<-.5)discard;float a=texture2D(tex,vec2((ch+u.x)/30.,u.y)).a;if(a<.05)discard;gl_FragColor=vec4(mix(col,hot,heat),a*mix(al,1.,heat));
    #include <colorspace_fragment>
    }`
  });
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4;
  let cur = ""; const use = (a, b) => { if (cur === a + b) return; cur = a + b; geo.setAttribute("A", at[a][0]); geo.setAttribute("a2", at[a][1]); geo.setAttribute("B", at[b][0]); geo.setAttribute("b2", at[b][1]); mat.uniforms.sA.value = data[a].size; mat.uniforms.sB.value = data[b].size; };
  use("print", "rings");
  return { mesh, u: mat.uniforms, use, paint };
}
