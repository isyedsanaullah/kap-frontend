import { useNavigate } from 'react-router-dom';
import { ArrowRight01Icon, PackageIcon } from '@hugeicons/core-free-icons';
import { Card, Label } from '../../components/ui';
import { HugeIcon } from '../../components/icons/HugeIcon';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const stock = Number(product.stock) || 0;

  const status =
    stock <= 0
      ? { variant: 'red', label: 'Out of Stock', barColor: 'bg-[#DC2626]', textCls: 'text-[#B91C1C] dark:text-[#F87171]' }
      : stock < 5
        ? { variant: 'yellow', label: 'Low Stock', barColor: 'bg-[#D97706]', textCls: 'text-[#B45309] dark:text-[#FBBF24]' }
        : { variant: 'green', label: 'In Stock', barColor: 'bg-[#289A48]', textCls: 'text-[#1E7B3A] dark:text-[#3DBE63]' };

  const progressPct = Math.max(0, Math.min(100, (stock / 25) * 100));

  return (
    <Card
      onClick={() => navigate(`/products/${product._id}`)}
      className="cursor-pointer group flex flex-col justify-between gap-4 hover:border-s-highlight transition-colors"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex items-center justify-center size-10 rounded-2xl bg-b-surface1 border border-s-subtle shrink-0">
              <HugeIcon icon={PackageIcon} size={18} tone="brand" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sub-title-1 font-bold text-t-primary group-hover:text-primary-01 transition-colors line-clamp-1">
                {product.name}
              </h3>
              {product.category && (
                <p className="text-caption text-t-secondary truncate mt-0.5">{product.category}</p>
              )}
            </div>
          </div>
          <Label variant={status.variant}>{stock}</Label>
        </div>

        {product.description && (
          <p className="text-caption text-t-secondary line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}
      </div>

      <div className="space-y-3 pt-2 border-t border-s-subtle">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-t-tertiary uppercase tracking-wider">
              Dimensions
            </p>
            <p className="text-caption font-medium text-t-primary truncate mt-0.5">
              {product.dimensions || '—'}
            </p>
          </div>
          <div className="text-right min-w-0">
            <p className="text-[11px] font-semibold text-t-tertiary uppercase tracking-wider">
              Buy Price
            </p>
            <p className="text-sub-title-2 font-mono font-bold text-t-primary tabular-nums mt-0.5">
              PKR {(Number(product.buyPrice) || 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-caption">
            <span className="text-t-secondary">{status.label}</span>
            <span className={`font-mono font-semibold tabular-nums flex items-center gap-1 ${status.textCls}`}>
              {stock} units
              <HugeIcon icon={ArrowRight01Icon} size={13} tone="muted" />
            </span>
          </div>
          <div className="w-full bg-b-depth2 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${status.barColor}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </Card>
  );
};

export default ProductCard;
