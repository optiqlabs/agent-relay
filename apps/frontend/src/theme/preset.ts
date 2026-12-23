import { definePreset, palette } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

const BLUE = '#0b57d0';

const blackOnWhite = {
  background: '#ffffff',
  borderColor: '#000000',
  color: '#000000',
};
const blackTag = { background: '#ffffff', color: '#000000' };

/** Aura in black, white and blue. Greys only draw borders and quiet text. */
export const preset = definePreset(Aura, {
  semantic: {
    primary: {
      ...palette(BLUE),
      color: BLUE,
      hoverColor: '#0842a0',
      activeColor: '#062e6f',
    },
    focusRing: { width: '2px', color: BLUE },
    // Phones zoom into a field whose text is smaller than this.
    formField: {
      fontSize: '1rem',
      paddingX: '0.75rem',
      paddingY: '0.5rem',
      color: '#000000',
      placeholderColor: '#5c5c5c',
      invalidBorderColor: '#000000',
    },
    text: { color: '#000000', hoverColor: '#000000', mutedColor: '#5c5c5c' },
  },
  components: {
    message: { error: blackOnWhite, info: blackOnWhite },
    tag: { danger: blackTag, warn: blackTag },
  },
});
