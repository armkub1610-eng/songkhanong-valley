// ผิวน้ำคลอง — ย้ายจากเกมต้นฉบับ (readable/game.mjs 24130–24156, 36641) ตาม Handoff.pdf หน้า 3
// Lambert + onBeforeCompile: ส่งตำแหน่งโลกไป fragment shader แล้วซ้อนคลื่น sin สองชุดตามแกน Z ของโลก
// smoothstep(1.33, 1.55, w) ทำสันคลื่นสีอ่อน ระดับน้ำขยับตามน้ำขึ้นน้ำลง
import * as THREE from 'three'

export const WATER = {
  color: 0x32a8b4,
  /** แผ่นน้ำเป็นกล่องบาง 230 × 0.1 × 230 */
  size: 230,
  thickness: 0.1,
  /** ระดับกลางของแผ่นน้ำ */
  level: -0.32,
  /** ช่วงขยับตามน้ำขึ้นน้ำลง (คูณค่า tide −1..1) */
  tideRange: 0.078,
  /** ระลอกเล็กตามเวลา */
  bob: 0.015,
  bobSpeed: 2,
}

export interface Water {
  mesh: THREE.Mesh
  /** seconds = เวลาจริงเป็นวินาที, tide = −1..1 (น้ำลง..น้ำขึ้น) */
  update(seconds: number, tide: number): void
  time(): number
}

export function createWater(scene: THREE.Object3D): Water {
  const time = { value: 0 }
  const material = new THREE.MeshLambertMaterial({ color: WATER.color })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time
    shader.vertexShader =
      'varying vec3 riverPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nriverPos=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 riverPos; uniform float time;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
 vec2 p=riverPos.xz;
 float w=sin(17.*p.y+sin(5.*p.x+time)+time*1.4)+.55*sin(23.*p.y-3.*p.x-time);
 float ripple=smoothstep(1.33,1.55,w);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.46,.66),.34+.26*sin(3.*p.x+w*.5));
 diffuseColor.rgb+=vec3(.32,.43,.38)*ripple;
 diffuseColor.rgb*=.94+.09*w;`,
      )
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(WATER.size, WATER.thickness, WATER.size), material)
  mesh.position.y = WATER.level
  mesh.castShadow = false
  mesh.receiveShadow = true
  mesh.name = 'water'
  scene.add(mesh)

  return {
    mesh,
    update(seconds, tide) {
      time.value = seconds
      mesh.position.y = WATER.level + tide * WATER.tideRange + WATER.bob * Math.sin(seconds * WATER.bobSpeed)
    },
    time: () => time.value,
  }
}
