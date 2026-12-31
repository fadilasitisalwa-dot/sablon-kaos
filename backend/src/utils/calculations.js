export function computePoStatus(totalAmount, dpPaid) {
  if (dpPaid <= 0) return 'BELUM DP';
  if (dpPaid >= totalAmount) return 'LUNAS';
  return 'DP MASUK';
}

export function computeHppMetrics({
  qty,
  blank_cost_per_pcs,
  ink_screen_cost_per_pcs,
  labor_cost_per_pcs,
  packaging_cost_per_pcs,
  selling_price_per_pcs,
}) {
  const hpp_per_pcs =
    blank_cost_per_pcs +
    ink_screen_cost_per_pcs +
    labor_cost_per_pcs +
    packaging_cost_per_pcs;
  const total_cost = hpp_per_pcs * qty;
  const total_revenue = selling_price_per_pcs * qty;
  const net_profit = total_revenue - total_cost;
  const margin_percent =
    total_revenue > 0 ? Number(((net_profit / total_revenue) * 100).toFixed(2)) : 0;

  let status_label = 'UNTUNG';
  if (net_profit < 0) {
    status_label = 'BONCOS';
  } else if (margin_percent < 15) {
    status_label = 'TIPIS';
  }

  return {
    hpp_per_pcs,
    total_cost,
    total_revenue,
    net_profit,
    margin_percent,
    status_label,
  };
}
