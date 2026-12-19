import * as THREE from 'three'
import { LIGHT } from '../data/light'
import { VISUAL } from '../data/visual'

export interface Water {
  mesh: THREE.Mesh
  /** time เป็นวินาที; tide −1..1 ขยับระดับน้ำ */
  update(time: number, tide: number): void
  time(): number
}

/** ผิวน้ำ: Lambert + onBeforeCompile ส่งตำแหน่งโลก XZ ไปซ้อนคลื่น sin สองชุด (Handoff หน้า 3) */
export function createWater(scene: THREE.Object3D, size: number): Water {
  const uTime = { value: 0 }
  const material = new THREE.MeshLambertMaterial({ color: VISUAL.colors.water })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime
    shader.vertexShader =
      'varying vec3 vWaterPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vWaterPos = (modelMatrix * vec4(position, 1.0)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 vWaterPos;\nuniform float uTime;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec2 wp = vWaterPos.xz;
        float wA = sin(15.0 * wp.y + sin(4.0 * wp.x + uTime) + uTime * 1.3);
        float wB = 0.55 * sin(21.0 * wp.y - 2.6 * wp.x - uTime * 0.9);
        float w = wA + wB;
        float crest = smoothstep(1.33, 1.55, w);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.47, 0.64), 0.32 + 0.24 * sin(2.7 * wp.x + w * 0.5));
        diffuseColor.rgb += vec3(0.3, 0.42, 0.38) * crest;
        diffuseColor.rgb *= 0.95 + 0.08 * w;`,
      )
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = VISUAL.water.level
  mesh.receiveShadow = true
  mesh.name = 'water'
  scene.add(mesh)
  return {
    mesh,
    update(time, tide) {
      uTime.value = time
      mesh.position.y = LIGHT.water.base + tide * LIGHT.water.amplitude + LIGHT.water.ripple * Math.sin(time * 2)
    },
    time: () => uTime.value,
  }
}
