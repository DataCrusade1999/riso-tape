import { useEffect, useRef, useState } from "react";
import { Cassette, Panel } from "@datacrusade1999/riso-tape/react";
import { canRender3D } from "@datacrusade1999/riso-tape/three/support";

// three.js is loaded here and nowhere else, so a device that keeps the flat cassette never gets it.
async function draw(canvas: HTMLCanvasElement) {
  const [{ Mesh, PerspectiveCamera, Scene, TorusKnotGeometry, WebGLRenderer }, { RisoMaterial }] = await Promise.all([
    import("three"),
    import("@datacrusade1999/riso-tape/three"),
  ]);
  const renderer = new WebGLRenderer({ canvas, alpha: true });
  const camera = new PerspectiveCamera(35, 2, 0.1, 50);
  camera.position.z = 9;
  const shape = new TorusKnotGeometry(1.4, 0.5, 160, 24);
  const ink = new RisoMaterial({ ink: "#ff48b0", shade: "#0078bf" });
  const knot = new Mesh(shape, ink);
  const scene = new Scene().add(knot);

  let frame = 0;
  const turn = () => {
    knot.rotation.y += 0.01;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(turn);
  };
  turn();
  return () => {
    cancelAnimationFrame(frame);
    shape.dispose();
    ink.dispose();
    renderer.dispose();
  };
}

export default function Example() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    // The preview is narrower than a page, so ask about the device only.
    if (!canRender3D({ minWidth: 0 })) return;
    let gone = false;
    let stop = () => {};
    draw(canvas.current!).then(
      (end) => {
        if (gone) return end();
        stop = end;
        setSolid(true);
      },
      () => {}, // It didn't load: the flat one stays.
    );
    return () => {
      gone = true;
      stop();
    };
  }, []);

  return (
    <Panel>
      <h2>Side A</h2>
      <canvas ref={canvas} hidden={!solid} width={600} height={300} aria-hidden="true" style={{ maxWidth: "100%" }} />
      {!solid && <Cassette name="Side A" />}
    </Panel>
  );
}
