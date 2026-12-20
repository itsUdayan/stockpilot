import { Link } from 'react-router-dom';
import { MOVEMENT_TYPES } from '../utils/constants.js';
import { formatChange, formatDateTime, formatNumber } from '../utils/format.js';

export default function MovementTable({ movements, showProduct = false }) {
  if (movements.length === 0) {
    return <p className="muted empty-inline">No stock movements yet.</p>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>When</th>
            {showProduct && <th>Product</th>}
            <th>Type</th>
            <th className="num">Change</th>
            <th className="num">Balance</th>
            <th>Note / reference</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => (
            <tr key={movement._id}>
              <td className="nowrap">{formatDateTime(movement.createdAt)}</td>
              {showProduct && (
                <td>
                  {movement.product ? (
                    <>
                      <Link to={`/products/${movement.product._id}`} className="cell-title">
                        {movement.product.name}
                      </Link>
                      <div className="muted mono">{movement.product.sku}</div>
                    </>
                  ) : (
                    <span className="muted">Deleted product</span>
                  )}
                </td>
              )}
              <td>
                <span className={`badge badge-move-${movement.type.toLowerCase()}`}>{MOVEMENT_TYPES[movement.type].label}</span>
              </td>
              <td className={`num ${movement.change < 0 ? 'text-danger' : movement.change > 0 ? 'text-success' : ''}`}>
                {formatChange(movement.change)}
              </td>
              <td className="num">{formatNumber(movement.balanceAfter)}</td>
              <td>
                {movement.note || <span className="muted">—</span>}
                {movement.reference && <div className="muted mono">{movement.reference}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
