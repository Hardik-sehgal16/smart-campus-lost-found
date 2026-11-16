import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Hero from '../components/landing/Hero';
import LiveActivity from '../components/landing/LiveActivity';
import HowItWorks from '../components/landing/HowItWorks';
import FeaturedItems from '../components/landing/FeaturedItems';
import AiExplainer from '../components/landing/AiExplainer';
import TrustSection from '../components/landing/TrustSection';
import CtaBand from '../components/landing/CtaBand';

export default function Home() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/items/stats')
      .then((r) => {
        const d = r.data.data;
        setStats({
          total: d.totals.items,
          lost: d.totals.lost,
          found: d.totals.found,
          reunitedRate: d.reunitedRate,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="page landing">
      <Hero user={user} stats={stats} />
      <LiveActivity />
      <HowItWorks />
      <FeaturedItems />
      <AiExplainer />
      <TrustSection />
      <CtaBand user={user} />
    </div>
  );
}
