import type { Room } from '../bands/rooms'
import Piles from './Piles'
import { SlotView, Stage, type StageProps } from './Stage'
import Word from './Word'

interface BandsSceneProps extends StageProps {
  wordSlot: HTMLElement
  pilesSlot: HTMLElement
  rooms: Room[]
}

export default function BandsScene({ wordSlot, pilesSlot, rooms, onReady, ...stage }: BandsSceneProps) {
  return (
    <Stage {...stage} slots={[wordSlot, pilesSlot]}>
      <SlotView name="word" slot={wordSlot} camera={{ position: [0, 0, 24], fov: 10 }} onReady={onReady}>
        <Word reduced={stage.reduced} />
      </SlotView>
      <SlotView name="piles" slot={pilesSlot} camera={{ position: [0, 0, 90], fov: 2.7 }} onReady={onReady}>
        <Piles rooms={rooms} reduced={stage.reduced} />
      </SlotView>
    </Stage>
  )
}
