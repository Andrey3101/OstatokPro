import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useAuthStore } from '../stores/authStore';

export const LoginScreen: React.FC = () => {
	const { login, isLoading } = useAuthStore();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [companyId, setCompanyId] = useState('');

	const onSubmit = async () => {
		try {
			await login(email.trim(), password, companyId.trim() || undefined);
		} catch (e) {
			Alert.alert('Ошибка входа', 'Проверьте введенные данные и попробуйте снова');
		}
	};

	return (
		<View style={styles.container}>
			<Text style={styles.title}>Вход</Text>

			<Text style={styles.label}>Email</Text>
			<TextInput
				style={styles.input}
				value={email}
				autoCapitalize="none"
				keyboardType="email-address"
				placeholder="you@example.com"
				onChangeText={setEmail}
			/>

			<Text style={styles.label}>Пароль</Text>
			<TextInput
				style={styles.input}
				value={password}
				secureTextEntry
				placeholder="••••••••"
				onChangeText={setPassword}
			/>

			<Text style={styles.label}>ID компании (опционально)</Text>
			<TextInput
				style={styles.input}
				value={companyId}
				placeholder="company_123"
				onChangeText={setCompanyId}
			/>

			<TouchableOpacity style={styles.button} onPress={onSubmit} disabled={isLoading}>
				{isLoading ? (
					<ActivityIndicator color="#fff" />
				) : (
					<Text style={styles.buttonText}>Войти</Text>
				)}
			</TouchableOpacity>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 24,
		backgroundColor: '#FFFFFF',
		justifyContent: 'center',
	},
	title: {
		fontSize: 24,
		fontWeight: '600',
		marginBottom: 16,
		textAlign: 'center',
	},
	label: {
		fontSize: 14,
		color: '#374151',
		marginTop: 12,
		marginBottom: 6,
	},
	input: {
		height: 44,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderRadius: 8,
		paddingHorizontal: 12,
		backgroundColor: '#F9FAFB',
	},
	button: {
		height: 48,
		borderRadius: 8,
		backgroundColor: '#3B82F6',
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 20,
	},
	buttonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
}); 