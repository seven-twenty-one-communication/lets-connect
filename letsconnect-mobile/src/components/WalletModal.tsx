import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  addTestCoins,
  getCoinPackages,
  getWalletTransactions,
  type CoinPackage,
  type CoinTransaction,
} from '../api/client';
import {Colors} from '../theme/colors';

interface WalletModalProps {
  visible: boolean;
  userId: string;
  coinBalance: number;
  onBalanceUpdated: (newBalance: number) => void;
  onClose: () => void;
}

export default function WalletModal({
  visible,
  userId,
  coinBalance,
  onBalanceUpdated,
  onClose,
}: WalletModalProps) {
  const [packages, setPackages] = useState<CoinPackage[]>([]);
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setIsLoading(true);
    Promise.all([
      getCoinPackages().catch(() => []),
      getWalletTransactions().catch(() => []),
    ])
      .then(([pkgs, txns]) => {
        setPackages(pkgs);
        setTransactions(txns);
      })
      .finally(() => setIsLoading(false));
  }, [visible]);

  const handleTestTopup = async (coins: number) => {
    setIsAdding(true);
    try {
      const updated = await addTestCoins(userId, coins);
      onBalanceUpdated(updated);
      const txns = await getWalletTransactions().catch(() => []);
      setTransactions(txns);
      Alert.alert('Coins Added', `Added ${coins} test coins to your wallet.`);
    } catch (err) {
      Alert.alert(
        'Top-up Unavailable',
        err instanceof Error
          ? err.message
          : 'Live Google Play Billing will be enabled in production.',
      );
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Caller Wallet</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Available Calling Coins</Text>
          <Text style={styles.balanceValue}>🪙 {coinBalance}</Text>
          <TouchableOpacity
            disabled={isAdding}
            onPress={() => handleTestTopup(100)}
            style={styles.devTopupBtn}>
            <Text style={styles.devTopupText}>
              {isAdding ? 'Adding…' : '+ Add 100 Dev Test Coins'}
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color={Colors.primary}
            style={{marginTop: 32}}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionTitle}>Coin Packages</Text>
            <View style={styles.packsGrid}>
              {packages.map(pkg => (
                <TouchableOpacity
                  key={pkg.id}
                  onPress={() =>
                    handleTestTopup(pkg.coinAmount + pkg.bonusCoins)
                  }
                  style={styles.packCard}>
                  <Text style={styles.packTitle}>{pkg.displayTitle}</Text>
                  <Text style={styles.packCoins}>
                    🪙 {pkg.coinAmount + pkg.bonusCoins}
                  </Text>
                  <Text style={styles.packPrice}>₹{pkg.priceInInr}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            {transactions.length === 0 ? (
              <Text style={styles.emptyText}>No transactions yet.</Text>
            ) : (
              transactions.map(txn => (
                <View key={txn.id} style={styles.txnRow}>
                  <View style={{flex: 1}}>
                    <Text style={styles.txnType}>{txn.transactionType}</Text>
                    <Text style={styles.txnDesc} numberOfLines={1}>
                      {txn.description || 'Wallet activity'}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.txnAmount,
                      {
                        color:
                          txn.amount >= 0 ? Colors.online : Colors.busy,
                      },
                    ]}>
                    {txn.amount >= 0 ? `+${txn.amount}` : txn.amount}
                  </Text>
                </View>
              ))
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 18,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  closeBtn: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  closeText: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  balanceCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.coins,
    alignItems: 'center',
    gap: 8,
  },
  balanceLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  balanceValue: {
    color: Colors.coins,
    fontSize: 34,
    fontWeight: '800',
  },
  devTopupBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    marginTop: 4,
  },
  devTopupText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContent: {
    padding: 20,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 6,
  },
  packsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  packCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  packTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  packCoins: {
    color: Colors.coins,
    fontSize: 16,
    fontWeight: '800',
  },
  packPrice: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  txnType: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  txnDesc: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  txnAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
});
