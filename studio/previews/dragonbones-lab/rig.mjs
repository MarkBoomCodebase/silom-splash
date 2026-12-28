import * as DB from '@cocos/dragonbones-js'

// The armature, timelines, ordering, visibility and matrices use the library
// shipped with Creator. This preview only needs to paint unrotated image slots.
const proxy = {
  dbInit() {}, dbClear() {}, dbUpdate() {}, dispatchDBEvent() {},
  hasDBEventListener() { return false }
}
class Region extends DB.TextureData {
  static toString() { return '[Silom Region]' }
}
class Atlas extends DB.TextureAtlasData {
  static toString() { return '[Silom Atlas]' }
  createTexture() { return DB.BaseObject.borrowObject(Region) }
}
class SpriteSlot extends DB.Slot {
  static toString() { return '[Silom SpriteSlot]' }
  // Canvas redraws the whole ordered list. It has no retained display nodes.
  _initDisplay() {} _disposeDisplay() {} _onUpdateDisplay() {}
  _addDisplay() {} _replaceDisplay() {} _removeDisplay() {}
  _updateZOrder() {} _updateVisible() {} _updateBlendMode() {}
  _updateColor() {} _updateFrame() {} _updateTransform() {}
  _identityTransform() {}
  _updateMesh() { throw Error('Only image slots are supported in this preview') }

  paint(ctx, image) {
    const opacity = this._colorTransform.alphaMultiplier
    if (!this.display || !this._textureData || !this.visible || !this.parent.visible || opacity <= 0) return
    const { x, y, width, height } = this._textureData.region
    const m = this.globalTransformMatrix
    ctx.save()
    ctx.globalAlpha = Math.min(1, opacity)
    ctx.transform(m.a, m.b, m.c, m.d, m.tx, m.ty)
    ctx.drawImage(image, x, y, width, height, -this._pivotX, -this._pivotY, width, height)
    ctx.restore()
  }
}
class CanvasFactory extends DB.BaseFactory {
  constructor() {
    super()
    this._dragonBones = new DB.DragonBones(proxy)
  }
  _buildTextureAtlasData(data) { return data || DB.BaseObject.borrowObject(Atlas) }
  _buildArmature(packet) {
    const arm = DB.BaseObject.borrowObject(DB.Armature)
    arm.init(packet.armature, proxy, proxy, this._dragonBones)
    return arm
  }
  _buildSlot(packet, slotData, displays) {
    const slot = DB.BaseObject.borrowObject(SpriteSlot)
    const image = {}
    slot.init(slotData, displays, image, image)
    return slot
  }
}
export function silomRig(skeleton, atlas, image) {
  DB.DragonBones.yDown = true // This isolated page draws in top-left canvas coordinates.
  const factory = new CanvasFactory()
  factory.parseDragonBonesData(skeleton)
  factory.parseTextureAtlasData(atlas, image)
  const meta=skeleton.armature[0]
  const arm = factory.buildArmature(meta.name, skeleton.name)
  const db = factory._dragonBones
  db.clock.add(arm)
  let current
  function play(name, blend = 0) {
    if (!blend) arm.animation.reset()
    current = blend ? arm.animation.fadeIn(name, blend, name === 'Idle' ? 0 : 1) :
      arm.animation.play(name, name === 'Idle' ? 0 : 1)
    if (!current) throw Error('Missing motion ' + name)
    db.advanceTime(0)
  }
  play('Idle')
  return {
    arm, play,
    get finished() { return current.isCompleted },
    get length() { return current.totalTime },
    get elapsed() { return current.currentTime },
    advance(dt) { db.advanceTime(Math.max(0, Math.min(dt, 0.05))) },
    render(canvas) {
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.save()
      ctx.translate(canvas.width / 2, canvas.height / 2)
      const zoom = Math.min(canvas.width / meta.aabb.width, canvas.height / meta.aabb.height)
      ctx.scale(zoom, zoom)
      for (const slot of arm.getSlots()) slot.paint(ctx, image)
      ctx.restore()
    }
  }
}
