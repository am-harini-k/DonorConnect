import {
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  WebGLRenderer,
} from 'three'

export function gpu(canvas, context) {
  const renderer = new WebGLRenderer({
    canvas,
    context,
    antialias: false,
    powerPreference: 'low-power',
  })
  renderer.setSize(384, 360, false)

  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1

  const u = {
    a: { value: null },
    b: { value: null },
    p: { value: new Vector2() },
    q: { value: new Vector2() },
    amount: { value: 0 },
  }

  const mat = new ShaderMaterial({
    uniforms: u,
    vertexShader:
      'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;
    uniform sampler2D a,b;
    uniform vec2 p,q;
    uniform float amount;
    void main(){
      vec2 xy=clamp(v,vec2(.5/384.,.5/360.),vec2(1.-.5/384.,1.-.5/360.));
      gl_FragColor=mix(texture2D(a,(xy+p)/3.),texture2D(b,(xy+q)/3.),amount);
    }`,
  })

  const geo = new PlaneGeometry(2, 2)
  scene.add(new Mesh(geo, mat))

  const cache = new Map()
  function lookup(img) {
    if (!cache.has(img)) {
      const t = new Texture(img)
      t.generateMipmaps = false
      t.minFilter = LinearFilter
      t.needsUpdate = true
      cache.set(img, t)
    }
    return cache.get(img)
  }

  return {
    draw(a, b, i, j, k) {
      u.a.value = lookup(a)
      u.b.value = lookup(b)
      u.p.value.set(i % 3, 2 - Math.floor(i / 3))
      u.q.value.set(j % 3, 2 - Math.floor(j / 3))
      u.amount.value = k
      renderer.render(scene, camera)
    },
    remove(img) {
      cache.get(img)?.dispose()
      cache.delete(img)
    },
    dispose() {
      for (const t of cache.values()) t.dispose()
      cache.clear()
      geo.dispose()
      mat.dispose()
      renderer.dispose()
    },
  }
}
