import House from './House'
import { SlotView, Stage, type StageProps } from './Stage'
import Towers from './Towers'

interface GazetteSceneProps extends StageProps {
  houseSlot: HTMLElement
  towersSlot: HTMLElement
}

export default function GazetteScene({ houseSlot, towersSlot, onReady, ...stage }: GazetteSceneProps) {
  return (
    <Stage {...stage} slots={[houseSlot, towersSlot]}>
      <SlotView name="house" slot={houseSlot} camera={{ position: [0, 0, 11], fov: 22 }} onReady={onReady}>
        <House reduced={stage.reduced} />
      </SlotView>
      <SlotView name="towers" slot={towersSlot} camera={{ position: [0, 0, 16], fov: 15 }} onReady={onReady}>
        <Towers reduced={stage.reduced} />
      </SlotView>
    </Stage>
  )
}
