// กล้องตัวเดียวของเกม สลับได้ระหว่างเพอร์สเปกทีฟ (โซนหน้าตาเดิม) กับออร์โธ (โซนพิกเซล 2D)
import * as THREE from 'three'

export class ViewCamera extends THREE.PerspectiveCamera {
  /** ความยาวด้านสั้นของจอในหน่วยโลก; 0 = เพอร์สเปกทีฟ */
  declare span: number

  setSpan(span: number): void {
    if (this.span === span) return
    this.span = span
    this.updateProjectionMatrix()
  }

  override updateProjectionMatrix(): void {
    super.updateProjectionMatrix()
    if (!this.span) return
    const h = (this.aspect >= 1 ? this.span : this.span / this.aspect) / 2
    const w = h * this.aspect
    this.projectionMatrix.makeOrthographic(-w, w, h, -h, this.near, this.far, this.coordinateSystem)
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
  }
}
