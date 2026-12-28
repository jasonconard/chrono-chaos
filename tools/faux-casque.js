/**
 * Un casque simulé, pour essayer la visite en VR sans casque : à coller dans la console du
 * navigateur sur l'accueil du jeu, avant d'ouvrir `#/casque?carte=town` depuis les réglages.
 * Il montre les deux images côte à côte. Il ne dit rien de la fluidité ni du confort.
 *
 *   casque.head.x / .y / .z, .yaw, .pitch      la tête, dans la pièce (m, rad)
 *   casque.press("right", 4)                   un appui bref (0 gâchette, 3 stick, 4 A/X, 5 B/Y)
 *   casque.hold("left", 5, true)               un appui tenu, puis `false`
 *   casque.stick("left", 0, -1)                un stick
 *   casque.sleep(true)                         le casque est retiré
 */
(() => {
  const head = { x: 0, y: 1.7, z: 0, yaw: 0, pitch: 0 };
  const hand = (side, x) => ({
    handedness: side,
    ...{ targetRayMode: "tracked-pointer", profiles: ["oculus-touch"] },
    ...{ gripSpace: { side }, targetRaySpace: { side } },
    at: { x, y: 1.1, z: -0.3 },
    gamepad: {
      ...{ connected: true, mapping: "xr-standard", axes: [0, 0, 0, 0] },
      buttons: Array.from({ length: 7 }, () => ({ pressed: false, value: 0 })),
    },
  });
  const hands = { left: hand("left", -0.25), right: hand("right", 0.25) };

  /** Une place et une orientation, comme un XRRigidTransform */
  const rigid = ({ x, y, z, yaw = 0, pitch = 0 }) => {
    const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
    const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
    const axes = [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp];
    const [a, b, c, d, e, f, g, h, i] = axes;
    const back = (u, v, w) => -(u * x + v * y + w * z);
    const half = [yaw / 2, pitch / 2];
    const [hy, wy] = [Math.sin(half[0]), Math.cos(half[0])];
    const [hp, wp] = [Math.sin(half[1]), Math.cos(half[1])];
    return {
      position: { x, y, z, w: 1 },
      orientation: { x: wy * hp, y: hy * wp, z: -hy * hp, w: wy * wp },
      matrix: new Float32Array([
        ...[a, b, c, 0, d, e, f, 0, g, h, i, 0],
        ...[x, y, z, 1],
      ]),
      inverse: {
        matrix: new Float32Array([
          ...[a, d, g, 0, b, e, h, 0, c, f, i, 0],
          ...[back(a, b, c), back(d, e, f), back(g, h, i), 1],
        ]),
      },
    };
  };

  const SIZE = { w: 1200, h: 600 };
  const [near, far, wide] = [0.02, 170, 1];
  let asleep = false;
  class Session extends EventTarget {
    renderState = {};
    count = 0;
    inputSources = [hands.left, hands.right];
    visibilityState = "visible";
    frameRate = 72;
    enabledFeatures = ["local-floor"];
    updateRenderState(state) {
      Object.assign(this.renderState, state);
    }
    requestReferenceSpace() {
      return Promise.resolve(new EventTarget());
    }
    requestAnimationFrame(next) {
      return window.requestAnimationFrame((time) => {
        next(time, this.frame());
        if (++this.count % 6 === 0) {
          this.renderState.baseLayer.show();
        }
      });
    }
    cancelAnimationFrame(id) {
      window.cancelAnimationFrame(id);
    }
    frame() {
      const tall = (wide * SIZE.h) / (SIZE.w / 2);
      const view = (eye, side) => ({
        eye,
        transform: rigid({
          ...head,
          x: head.x + side * 0.0315 * Math.cos(head.yaw),
          z: head.z - side * 0.0315 * Math.sin(head.yaw),
        }),
        projectionMatrix: new Float32Array([
          ...[1 / wide, 0, 0, 0, 0, 1 / tall, 0, 0],
          ...[0, 0, (far + near) / (near - far), -1],
          ...[0, 0, (2 * far * near) / (near - far), 0],
        ]),
      });
      return {
        session: this,
        getViewerPose: () =>
          asleep
            ? null
            : {
                transform: rigid(head),
                views: [view("left", -1), view("right", 1)],
              },
        getPose: ({ side }) => ({ transform: rigid(hands[side].at) }),
      };
    }
    end() {
      this.renderState.baseLayer.screen.remove();
      this.dispatchEvent(new Event("end"));
      return Promise.resolve();
    }
  }

  // (sans lui, three dessine dans XRWebGLLayer, plus simple à imiter)
  window.XRWebGLBinding = undefined;
  window.XRWebGLLayer = class {
    framebufferWidth = SIZE.w;
    framebufferHeight = SIZE.h;
    constructor(_session, gl) {
      this.gl = gl;
      const { w, h } = SIZE;
      const before = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      this.framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
      for (const [format, place] of [
        [gl.RGBA8, gl.COLOR_ATTACHMENT0],
        [gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT],
      ]) {
        const buffer = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
        gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h);
        const { FRAMEBUFFER, RENDERBUFFER } = gl;
        gl.framebufferRenderbuffer(FRAMEBUFFER, place, RENDERBUFFER, buffer);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, before);
      this.screen = document.createElement("canvas");
      Object.assign(this.screen, { width: w, height: h });
      this.screen.style.cssText =
        "position:fixed;left:0;bottom:0;width:100%;z-index:9999";
      document.body.append(this.screen);
    }
    /** Montre les deux images dans la page */
    show() {
      const { gl, framebuffer } = this;
      const { w, h } = SIZE;
      const before = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      const pixels = new Uint8ClampedArray(w * h * 4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, before);
      const image = new ImageData(w, h);
      for (let y = 0; y < h; y++) {
        const row = pixels.subarray(y * w * 4, (y + 1) * w * 4);
        image.data.set(row, (h - 1 - y) * w * 4);
      }
      this.screen.getContext("2d").putImageData(image, 0, 0);
    }
    getViewport({ eye }) {
      const { w, h } = SIZE;
      return { x: eye === "left" ? 0 : w / 2, y: 0, width: w / 2, height: h };
    }
  };
  WebGL2RenderingContext.prototype.makeXRCompatible = () => Promise.resolve();
  const casque = {
    ...{ head, hands, session: null },
    hold(side, button, on) {
      const pressed = { pressed: on, value: on ? 1 : 0 };
      Object.assign(hands[side].gamepad.buttons[button], pressed);
    },
    press(side, button, time = 80) {
      this.hold(side, button, true);
      setTimeout(() => this.hold(side, button, false), time);
    },
    stick(side, x, y) {
      Object.assign(hands[side].gamepad.axes, { 2: x, 3: y });
    },
    sleep(on) {
      asleep = on;
    },
  };
  window.casque = casque;
  Object.defineProperty(navigator, "xr", {
    configurable: true,
    value: {
      isSessionSupported: (mode) => Promise.resolve(mode === "immersive-vr"),
      requestSession: () => {
        casque.session = new Session();
        return Promise.resolve(casque.session);
      },
    },
  });
})();
