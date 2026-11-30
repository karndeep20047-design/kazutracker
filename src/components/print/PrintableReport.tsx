"use client";

import React from "react";
import {
  type TransferSession,
  type UserProfile,
  getItemTotal,
  getSessionTotalQuantity,
  getSubTotal,
} from "@/lib/types";
import { formatDateTime, getTransferTypeLabel } from "@/lib/utils";

interface PrintableReportProps {
  session: TransferSession | null;
  profile: UserProfile;
}

export function PrintableReport({ session, profile }: PrintableReportProps) {
  if (!session) return null;

  const grandTotal = getSessionTotalQuantity(session);

  return (
    <div className="print-only text-black bg-white p-2">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-black pb-4 mb-5">
        <div>
          <div className="text-xl font-bold tracking-tight">{profile.companyName}</div>
          <div className="text-xs text-gray-600">{profile.warehouseLocation}</div>
          <div className="text-xs text-gray-600 mt-1">
            Prepared by: {profile.fullName} ({profile.role}) · {profile.email}
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold uppercase tracking-wider">
            {getTransferTypeLabel(session.type)} Report
          </div>
          <div className="text-base font-semibold mt-0.5">{session.title}</div>
          {session.reference && (
            <div className="text-xs text-gray-700">Ref: {session.reference}</div>
          )}
          <div className="text-xs font-mono text-gray-600 mt-1">
            Created: {formatDateTime(session.createdAt)}
          </div>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full border-collapse text-left text-xs mb-6">
        <thead>
          <tr className="border-b border-black bg-gray-100">
            <th className="py-2 px-2 w-8">#</th>
            <th className="py-2 px-2">Product</th>
            <th className="py-2 px-2 w-16">Unit</th>
            <th className="py-2 px-2 text-right w-20">General</th>
            <th className="py-2 px-2">Sub-Notes</th>
            <th className="py-2 px-2 text-right w-20">Noted</th>
            <th className="py-2 px-2 text-right w-20">Total</th>
          </tr>
        </thead>
        <tbody>
          {session.items.map((item, idx) => {
            const subQty = getSubTotal(item);
            const total = getItemTotal(item);
            return (
              <tr key={item.id} className="border-b border-gray-300">
                <td className="py-2 px-2 font-mono">{idx + 1}</td>
                <td className="py-2 px-2 font-semibold">
                  {item.name}
                  {item.sku ? (
                    <span className="font-mono font-normal text-gray-600 ml-1.5">
                      ({item.sku})
                    </span>
                  ) : null}
                </td>
                <td className="py-2 px-2">{item.unit}</td>
                <td className="py-2 px-2 text-right font-mono">{item.baseQuantity}</td>
                <td className="py-2 px-2">
                  {item.subItems.length > 0
                    ? item.subItems.map((s) => `${s.note} (${s.quantity})`).join(", ")
                    : "—"}
                </td>
                <td className="py-2 px-2 text-right font-mono">{subQty}</td>
                <td className="py-2 px-2 text-right font-mono font-bold">{total}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-black font-bold">
            <td colSpan={6} className="py-2.5 px-2 text-right uppercase text-[11px]">
              Grand Total ({session.items.length} products)
            </td>
            <td className="py-2.5 px-2 text-right font-mono text-sm">{grandTotal}</td>
          </tr>
        </tfoot>
      </table>

      {/* Sign-off lines */}
      <div className="grid grid-cols-2 gap-12 pt-8 text-xs text-gray-700">
        <div>
          <div className="border-t border-gray-500 pt-1.5">Counted By / Signature</div>
        </div>
        <div>
          <div className="border-t border-gray-500 pt-1.5">Verified By / Date</div>
        </div>
      </div>
    </div>
  );
}
