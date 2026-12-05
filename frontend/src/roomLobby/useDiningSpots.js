import { useEffect, useState } from 'react';
import { fetchRestaurants } from '../api';
import { normalizeSpot } from './roomUtils';

export function useDiningSpots(fallbackSpots) {
  const [diningSpots, setDiningSpots] = useState(() =>
    fallbackSpots.map(normalizeSpot)
  );

  useEffect(() => {
    let active = true;

    fetchRestaurants({ limit: 200 })
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setDiningSpots(list.map(normalizeSpot));
        }
      })
      .catch(() => {
        // Keep fallback spots if the restaurant endpoint is unreachable.
      });

    return () => {
      active = false;
    };
  }, []);

  return [diningSpots, setDiningSpots];
}