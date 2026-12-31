import * as fabric from "fabric";

/** How close (in px) a click has to be to thin lines and small shapes. */
export const NEAR_TOLERANCE = 4;

/**
 * Fabric hit-tests against bounding boxes, so an L-shaped path or an unfilled
 * outline swallows clicks meant for whatever is visible underneath it.
 * This canvas picks the element that is actually painted under the pointer:
 *  - shapes are matched on their visible pixels
 *  - text and images are matched on their box (gaps between letters still count)
 *  - groups are matched only where one of their children is
 */
export class PreciseCanvas extends fabric.Canvas {
  private useBoundingBoxes = false;

  findTarget(e: fabric.TPointerEvent): fabric.FabricObject | undefined {
    // exactly under the pointer first, then anything close to it
    for (const tolerance of [0, NEAR_TOLERANCE]) {
      this.setTargetFindTolerance(tolerance);
      const target = super.findTarget(e);
      if (target) return target;
    }

    // Empty area inside an upload: it can still be selected and dragged as a
    // whole, but no individual element was clicked.
    this.useBoundingBoxes = true;
    try {
      const target = super.findTarget(e);
      this.targets = [];
      return target;
    } finally {
      this.useBoundingBoxes = false;
    }
  }

  _checkTarget(obj: fabric.FabricObject, pointer: fabric.Point): boolean {
    if (!super._checkTarget(obj, pointer)) return false;
    if (
      this.useBoundingBoxes ||
      obj instanceof fabric.FabricText ||
      obj instanceof fabric.FabricImage
    ) {
      return true;
    }
    if (obj instanceof fabric.Group) {
      return obj.getObjects().some((child) => this._checkTarget(child, pointer));
    }
    return !this.isTargetTransparent(obj, pointer.x, pointer.y);
  }
}
