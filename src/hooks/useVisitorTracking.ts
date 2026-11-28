import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { trackPageView } from '../services/analyticsService';

/**
 * Global visitor tracking hook that records page views on client-side SPA route transitions.
 */
export function useVisitorTracking(): void {
  const location = useLocation();
  const { currentUser } = useApp();

  useEffect(() => {
    trackPageView(location.pathname, currentUser);
  }, [location.pathname, currentUser]);
}
