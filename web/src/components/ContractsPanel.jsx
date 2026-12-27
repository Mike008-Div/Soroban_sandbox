function DeployedAt({ value }) {
  const date = new Date(value ?? NaN);
  if (Number.isNaN(date.getTime())) return "unknown time";
  return <time dateTime={date.toISOString()}>{date.toLocaleString()}</time>;
}

export default function ContractsPanel({ contracts, loading }) {
  if (loading) {
    return (
      <div className="panel">
        <h2>Contracts</h2>
        <p className="empty">Loading contracts...</p>
      </div>
    );
  }

  const names = Object.keys(contracts || {});
  return (
    <section className="panel" aria-labelledby="contracts-heading">
      <h2 id="contracts-heading">Contracts ({names.length})</h2>
      {names.length === 0 ? (
        <p className="empty">
          No contracts deployed yet. Run <code>sandbox deploy &lt;wasm&gt;</code>.
        </p>
      ) : (
        names.map((name) => (
          <div className="row" key={name}>
            <div>
              <div>{name}</div>
              <div className="meta">
                Deployed by {contracts[name].deployedBy || "unknown"}, <DeployedAt value={contracts[name].deployedAt} />
              </div>
            </div>
            <span className="mono">{contracts[name].contractId}</span>
          </div>
        ))
      )}
    </section>
  );
}
