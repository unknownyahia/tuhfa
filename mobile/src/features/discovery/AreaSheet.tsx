import React from 'react';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { RadioList } from '../../ui/Choice';
import { Sheet } from '../../ui/Sheet';
import { WIDE_AREAS } from '../../shared';
import { useLaunchAreas } from '../config/PublicConfigContext';

const ANYWHERE = 'anywhere';

type AreaSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  /** Null means all of Qatar. */
  onChoose: (areaId: string | null) => void;
  hasAnywhere?: boolean;
};

/** The areas to pick one from. */
export function AreaSheet({ isOpen, onClose, onChoose, hasAnywhere = true }: AreaSheetProps) {
  const c = useCopy();
  const { language } = useLocalization();
  const open = useLaunchAreas();
  const areas = open.map((area) => ({ id: area.id, label: area.name[language] }));
  // All of Doha is something to look in, and too large to say where something is.
  const wide = WIDE_AREAS.filter((area) => open.filter(({ id }) => area.areaIds.includes(id)).length > 1).map((area) => ({ id: area.id, label: area.name[language] }));
  return (
    <Sheet title={c('explore.where')} isOpen={isOpen} onClose={onClose}>
      <RadioList
        label={c('explore.where')}
        options={hasAnywhere ? [{ id: ANYWHERE, label: c('explore.anywhere') }, ...wide, ...areas] : areas}
        value={hasAnywhere ? ANYWHERE : null}
        onChange={(id) => {
          onChoose(id === ANYWHERE ? null : id);
          onClose();
        }}
      />
    </Sheet>
  );
}
