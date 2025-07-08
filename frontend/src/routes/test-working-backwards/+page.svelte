<script lang="ts">
	import { onMount } from 'svelte';
	import OfflineWorkingBackwardsBoard from './OfflineWorkingBackwardsBoard.svelte';
	import type { WorkingBackwardsAnalysis } from '$lib/types/domains.types';

	let analysis: WorkingBackwardsAnalysis | null = null;
	let loading = false;

	// Mock analysis pour tester
	const mockAnalysis: WorkingBackwardsAnalysis = {
		id: 'test-analysis-1',
		cvpId: 'test-cvp-1',
		title: 'Test Working Backwards Analysis',
		description: 'Test de la fonctionnalité de stacking des post-its',
		postIts: [],
		currentStep: 'customer',
		isCompleted: false,
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString()
	};

	onMount(() => {
		analysis = mockAnalysis;
	});
</script>

<svelte:head>
	<title>Test Working Backwards - Stacking</title>
</svelte:head>

<div class="container mx-auto p-6">
	<div class="mb-6">
		<h1 class="text-3xl font-bold text-gray-900 mb-2">Test Working Backwards - Stacking</h1>
		<p class="text-gray-600">
			Page de test pour la fonctionnalité de stacking des post-its dans Working Backwards
		</p>
	</div>

	{#if analysis}
		<div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
			<OfflineWorkingBackwardsBoard {analysis} />
		</div>
	{:else}
		<div class="flex justify-center items-center h-64">
			<div class="loading loading-spinner loading-lg"></div>
		</div>
	{/if}
</div>

<style>
	.container {
		max-width: 1400px;
	}
</style>