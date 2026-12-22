import React from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { billingService } from '../../services/billing.service';
import { Button } from '../UI/Button';

export const InvoiceDownloads: React.FC<{ paymentId: number }> = ({ paymentId }) => {
  const download = (format: 'pdf' | 'xml') => {
    billingService.downloadInvoice(paymentId, format).catch(() => toast.error('Não foi possível baixar a nota.'));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-slate-600">Nota de teste, sem valor fiscal:</span>
      <Button size="sm" variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => download('pdf')}>
        Baixar PDF
      </Button>
      <Button size="sm" variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => download('xml')}>
        Baixar XML
      </Button>
    </div>
  );
};
