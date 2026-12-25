import { BLOCK_ENERGY, totalMinutes } from '../format.js';
import Barbell from './Barbell.jsx';

/** A workout as a barbell with one plate per block. Plates show the minutes. */
export default function WorkoutBarbell({ blocks }) {
  let start = 0;
  const plates = blocks.map((block) => {
    const plate = {
      start,
      length: block.minutes,
      energy: BLOCK_ENERGY[block.type],
      label: `${block.label}, ${block.minutes} min`,
      text: block.minutes,
    };
    start += block.minutes;
    return plate;
  });

  return <Barbell plates={plates} total={totalMinutes(blocks)} />;
}
