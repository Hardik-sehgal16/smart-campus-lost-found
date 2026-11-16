import ItemDiscovery from '../components/ItemDiscovery';

export default function Browse() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Browse reports</h1>
        <p className="muted">Everything reported on campus right now — filter, search, and open a report to claim it.</p>
      </div>
      <ItemDiscovery />
    </div>
  );
}
