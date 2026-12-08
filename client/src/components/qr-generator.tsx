import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QRGenerator() {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");

  const { data: qrData } = useQuery({
    queryKey: ["/api/qr-code"],
    staleTime: Infinity,
  });

  useEffect(() => {
    if (qrData && typeof qrData === 'object' && 'qrUrl' in qrData) {
      QRCode.toDataURL(qrData.qrUrl as string, { width: 128, margin: 1 })
        .then((url: string) => setQrCodeDataUrl(url))
        .catch((err: any) => console.error(err));
    }
  }, [qrData]);

  return (
    <Card className="bg-white p-4 rounded-lg mb-4">
      <CardContent className="p-0 text-center">
        {qrCodeDataUrl ? (
          <img 
            src={qrCodeDataUrl} 
            alt="QR Code for test kit registration"
            className="w-32 h-32 mx-auto"
          />
        ) : (
          <div className="w-32 h-32 mx-auto bg-gray-900 rounded-lg flex items-center justify-center">
            <div className="w-24 h-24 bg-white rounded grid grid-cols-8 gap-px p-1">
              {/* QR code pattern simulation */}
              {Array.from({ length: 64 }).map((_, i) => (
                <div 
                  key={i} 
                  className={`${Math.random() > 0.5 ? 'bg-black' : 'bg-white'}`}
                ></div>
              ))}
            </div>
          </div>
        )}
        <p className="text-gray-600 text-xs mt-2">Scan this code with your test kit</p>
      </CardContent>
    </Card>
  );
}
