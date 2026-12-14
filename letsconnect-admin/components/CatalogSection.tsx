'use client';

import React, { useState } from 'react';
import { Coins, Gift as GiftIcon, Plus, Power, Tag } from 'lucide-react';
import {
  createAdminCategory,
  createAdminGift,
  createAdminPackage,
  updateAdminCategory,
  updateAdminGift,
  updateAdminPackage,
} from '@/lib/adminApi';
import { AdminCategory, AdminCoinPackage, AdminGift } from '@/lib/types';

interface CatalogSectionProps {
  packages: AdminCoinPackage[];
  gifts: AdminGift[];
  categories: AdminCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CatalogSection({
  packages,
  gifts,
  categories,
  onRefresh,
  onToast,
}: CatalogSectionProps) {
  const [subTab, setSubTab] = useState<'packages' | 'gifts' | 'categories'>(
    'packages',
  );
  const [busy, setBusy] = useState(false);

  // New Coin Package Form
  const [packProductId, setPackProductId] = useState('');
  const [packTitle, setPackTitle] = useState('');
  const [packCoins, setPackCoins] = useState('250');
  const [packBonus, setPackBonus] = useState('25');
  const [packInr, setPackInr] = useState('199');

  // New Gift Form
  const [giftName, setGiftName] = useState('');
  const [giftEmoji, setGiftEmoji] = useState('💎');
  const [giftPrice, setGiftPrice] = useState('150');

  // New Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const handleCreatePack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packProductId.trim() || !packTitle.trim()) return;
    setBusy(true);
    try {
      await createAdminPackage({
        playProductId: packProductId.trim(),
        displayTitle: packTitle.trim(),
        coinAmount: parseInt(packCoins, 10) || 100,
        bonusCoins: parseInt(packBonus, 10) || 0,
        priceInInr: parseFloat(packInr) || 99,
        isActive: true,
      });
      setPackProductId('');
      setPackTitle('');
      onToast('Created new coin recharge pack.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to create pack.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftName.trim() || !giftEmoji.trim()) return;
    setBusy(true);
    try {
      await createAdminGift({
        name: giftName.trim(),
        emoji: giftEmoji.trim(),
        coinPrice: parseInt(giftPrice, 10) || 25,
        isActive: true,
      });
      setGiftName('');
      onToast('Added new in-call virtual gift.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to create gift.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setBusy(true);
    try {
      await createAdminCategory({
        name: catName.trim(),
        description: catDesc.trim() || undefined,
        displayOrder: categories.length + 1,
        isActive: true,
      });
      setCatName('');
      setCatDesc('');
      onToast('Added new Discover topic category.');
      await onRefresh();
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to create category.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('packages')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold border transition ${
            subTab === 'packages'
              ? 'border-[#FFB800] bg-[#FFB800]/15 text-[#FFB800]'
              : 'border-[#342454] bg-[#1A1030] text-slate-300'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          Coin Packs ({packages.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('gifts')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold border transition ${
            subTab === 'gifts'
              ? 'border-[#E11D74] bg-[#E11D74]/15 text-[#E11D74]'
              : 'border-[#342454] bg-[#1A1030] text-slate-300'
          }`}
        >
          <GiftIcon className="w-3.5 h-3.5" />
          Virtual Gifts ({gifts.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('categories')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold border transition ${
            subTab === 'categories'
              ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
              : 'border-[#342454] bg-[#1A1030] text-slate-300'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          Discover Topics ({categories.length})
        </button>
      </div>

      {/* COIN PACKAGES */}
      {subTab === 'packages' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {packages.map((pack) => (
              <div
                key={pack.id}
                className="rounded-2xl border border-[#342454] bg-[#1A1030] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-white">
                      {pack.displayTitle}
                    </h4>
                    <p className="text-[11px] font-mono text-slate-400">
                      {pack.playProductId}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      pack.isActive
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : 'bg-slate-700/60 text-slate-400'
                    }`}
                  >
                    {pack.isActive ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs bg-[#0D081A]/70 rounded-xl p-3 border border-[#342454]/60">
                  <div>
                    <div className="font-mono font-bold text-[#FFB800]">
                      {pack.coinAmount} + {pack.bonusCoins} bonus
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Total: {pack.coinAmount + pack.bonusCoins} coins
                    </div>
                  </div>
                  <div className="text-base font-mono font-black text-white">
                    ₹{pack.priceInInr}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await updateAdminPackage(pack.id, {
                        isActive: !pack.isActive,
                      });
                      onToast(
                        `${pack.displayTitle} is now ${!pack.isActive ? 'Active' : 'Hidden'}.`,
                      );
                      await onRefresh();
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#342454] bg-[#261844] py-2 text-xs font-bold text-slate-200 hover:border-[#00D4FF]/50 transition"
                >
                  <Power className="w-3.5 h-3.5" />
                  {pack.isActive ? 'Disable Pack' : 'Enable Pack'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreatePack}
            className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#FFB800]" />
              Add Coin Pack
            </h3>
            <input
              type="text"
              placeholder="Product ID (e.g. coins_250)"
              value={packProductId}
              onChange={(e) => setPackProductId(e.target.value)}
              className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs font-mono text-white"
              required
            />
            <input
              type="text"
              placeholder="Display Title (e.g. Value Pack)"
              value={packTitle}
              onChange={(e) => setPackTitle(e.target.value)}
              className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs text-white"
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={1}
                placeholder="Coins"
                value={packCoins}
                onChange={(e) => setPackCoins(e.target.value)}
                className="rounded-xl border border-[#342454] bg-[#0D081A] px-2.5 py-2 text-xs font-mono text-white"
                required
              />
              <input
                type="number"
                min={0}
                placeholder="Bonus"
                value={packBonus}
                onChange={(e) => setPackBonus(e.target.value)}
                className="rounded-xl border border-[#342454] bg-[#0D081A] px-2.5 py-2 text-xs font-mono text-white"
              />
              <input
                type="number"
                min={1}
                placeholder="INR ₹"
                value={packInr}
                onChange={(e) => setPackInr(e.target.value)}
                className="rounded-xl border border-[#342454] bg-[#0D081A] px-2.5 py-2 text-xs font-mono text-white"
                required
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-2.5 text-xs font-bold text-white shadow-neon disabled:opacity-50"
            >
              Create Coin Pack
            </button>
          </form>
        </div>
      )}

      {/* VIRTUAL GIFTS */}
      {subTab === 'gifts' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {gifts.map((gift) => (
              <div
                key={gift.id}
                className="rounded-2xl border border-[#342454] bg-[#1A1030] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{gift.emoji}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      gift.isActive
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : 'bg-slate-700/60 text-slate-400'
                    }`}
                  >
                    {gift.isActive ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{gift.name}</div>
                  <div className="text-xs font-mono font-bold text-[#FFB800]">
                    {gift.coinPrice} coins
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await updateAdminGift(gift.id, {
                        isActive: !gift.isActive,
                      });
                      onToast(
                        `${gift.name} is now ${!gift.isActive ? 'Active' : 'Hidden'}.`,
                      );
                      await onRefresh();
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="rounded-xl border border-[#342454] bg-[#261844] py-1.5 text-[11px] font-bold text-slate-200 hover:border-[#00D4FF]/50 transition"
                >
                  {gift.isActive ? 'Hide Gift' : 'Enable Gift'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateGift}
            className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#E11D74]" />
              Add In-Call Gift
            </h3>
            <div className="grid grid-cols-4 gap-2">
              <input
                type="text"
                value={giftEmoji}
                onChange={(e) => setGiftEmoji(e.target.value)}
                placeholder="💎"
                className="rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-center text-base"
                required
              />
              <input
                type="text"
                value={giftName}
                onChange={(e) => setGiftName(e.target.value)}
                placeholder="Gift Name"
                className="col-span-3 rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs text-white"
                required
              />
            </div>
            <input
              type="number"
              min={1}
              value={giftPrice}
              onChange={(e) => setGiftPrice(e.target.value)}
              placeholder="Price in Coins"
              className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs font-mono text-white"
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-2.5 text-xs font-bold text-white shadow-neon disabled:opacity-50"
            >
              Add Gift
            </button>
          </form>
        </div>
      )}

      {/* TOPIC CATEGORIES */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl border border-[#342454] bg-[#1A1030] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">{cat.name}</h4>
                    <p className="text-[11px] font-mono text-[#00D4FF]">
                      /{cat.slug}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      cat.isActive
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : 'bg-slate-700/60 text-slate-400'
                    }`}
                  >
                    {cat.isActive ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                </div>
                {cat.description && (
                  <p className="text-xs text-slate-400">{cat.description}</p>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await updateAdminCategory(cat.id, {
                        isActive: !cat.isActive,
                      });
                      onToast(
                        `${cat.name} is now ${!cat.isActive ? 'Active' : 'Hidden'}.`,
                      );
                      await onRefresh();
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="rounded-xl border border-[#342454] bg-[#261844] py-1.5 text-[11px] font-bold text-slate-200 hover:border-[#00D4FF]/50 transition"
                >
                  {cat.isActive ? 'Hide Topic' : 'Enable Topic'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateCategory}
            className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#00D4FF]" />
              Add Discover Topic
            </h3>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Topic Name (e.g. Late Night Talks)"
              className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs text-white"
              required
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-2.5 text-xs font-bold text-white shadow-neon disabled:opacity-50"
            >
              Add Topic
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
