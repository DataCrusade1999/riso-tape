import type { RefObject } from 'react'
import type { SimShared } from '../sim'
import Cassette from './Cassette'
import Reels from './Reels'
import { SlotView, Stage, type StageProps } from './Stage'

interface SceneProps extends StageProps {
  heroSlot: HTMLElement
  reelsSlot: HTMLElement
  sim: RefObject<SimShared>
}

export default function Scene3D({ heroSlot, reelsSlot, sim, onReady, ...stage }: SceneProps) {
  return (
    <Stage {...stage} slots={[heroSlot, reelsSlot]}>
      <SlotView name="hero" slot={heroSlot} camera={{ position: [0, 0, 8.4], fov: 30 }} onReady={onReady}>
        <Cassette reduced={stage.reduced} />
      </SlotView>
      <SlotView name="reels" slot={reelsSlot} camera={{ position: [0, 0, 9], fov: 30 }} onReady={onReady}>
        <Reels sim={sim} reduced={stage.reduced} />
      </SlotView>
    </Stage>
  )
}
