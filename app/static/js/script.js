document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    const toggleBtn = document.getElementById('theme-toggle');

    const syncToggleState = (theme) => {
        if (!toggleBtn) return;
        const isDark = theme === 'dark';
        toggleBtn.setAttribute('aria-pressed', String(isDark));
        toggleBtn.setAttribute(
            'aria-label',
            isDark ? 'Switch to light mode' : 'Switch to dark mode'
        );
        toggleBtn.setAttribute(
            'title',
            isDark ? 'Switch to light mode' : 'Switch to dark mode'
        );
    };

    const currentTheme = root.getAttribute('data-theme') || 'light';
    syncToggleState(currentTheme);

    document.querySelectorAll('.progress-fill[data-progress]').forEach((bar) => {
        const pct = Number(bar.getAttribute('data-progress')) || 0;
        bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    });

    document.querySelectorAll('.flash-close').forEach((btn) => {
        btn.addEventListener('click', () => {
            const flash = btn.closest('.flash');
            if (!flash) return;
            flash.style.opacity = '0';
            flash.style.transform = 'translateY(-4px)';
            setTimeout(() => flash.remove(), 200);
        });
    });

    // ==========================================
    // Analytics Charts (Line + Pie)
    // ==========================================
    const dashboardEl = document.querySelector('.dashboard-grid[data-stats-url]');
    const lineCanvas = document.getElementById('completionLineChart');
    const pieCanvas = document.getElementById('dailyPieChart');
    const rangeSelect = document.getElementById('range-select');
    const pieDateInput = document.getElementById('pie-date-input');
    const pieEmptyState = document.getElementById('pie-empty-state');
    const pieCompletedEl = document.getElementById('pie-completed-count');
    const piePendingEl = document.getElementById('pie-pending-count');
    const pieSubtitleEl = document.getElementById('pie-date-subtitle');

    let lineChart = null;
    let pieChart = null;
    let lastStats = null;

    const getChartPalette = () => {
        const isDark = root.getAttribute('data-theme') === 'dark';
        return {
            text: isDark ? '#94a3b8' : '#475569',
            grid: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.07)',
            lineBorder: isDark ? '#818cf8' : '#4f46e5',
            lineFill: isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(79, 70, 229, 0.12)',
            pointBg: isDark ? '#0b1120' : '#ffffff',
            completed: '#10b981',
            pending: '#f59e0b',
            surfaceBorder: isDark ? '#111827' : '#ffffff',
        };
    };

    const renderCharts = (stats) => {
        if (typeof Chart === 'undefined' || !lineCanvas || !pieCanvas) return;
        lastStats = stats;
        const palette = getChartPalette();

        // 1. Line Chart: Completion % Over Time
        if (lineChart) {
            lineChart.destroy();
        }
        lineChart = new Chart(lineCanvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: stats.display_labels,
                datasets: [
                    {
                        label: 'Completed %',
                        data: stats.percentages,
                        borderColor: palette.lineBorder,
                        backgroundColor: palette.lineFill,
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.32,
                        pointRadius: stats.days > 30 ? 2 : 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: palette.pointBg,
                        pointBorderColor: palette.lineBorder,
                        pointBorderWidth: 2,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                onClick: (_event, elements) => {
                    if (!elements || elements.length === 0) return;
                    const idx = elements[0].index;
                    const clickedDate = stats.labels[idx];
                    if (clickedDate && pieDateInput) {
                        pieDateInput.value = clickedDate;
                        loadStats();
                    }
                },
                plugins: {
                    legend: {
                        display: false,
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const idx = ctx.dataIndex;
                                const done = stats.completed_counts[idx] || 0;
                                const total = stats.totals[idx] || 0;
                                return ` ${ctx.parsed.y}% (${done}/${total} tasks)`;
                            },
                        },
                    },
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                        },
                        ticks: {
                            color: palette.text,
                            maxTicksLimit: 7,
                            font: { size: 11 },
                        },
                    },
                    y: {
                        min: 0,
                        max: 100,
                        grid: {
                            color: palette.grid,
                        },
                        ticks: {
                            color: palette.text,
                            stepSize: 25,
                            font: { size: 11 },
                            callback: (value) => `${value}%`,
                        },
                    },
                },
            },
        });

        // 2. Pie Chart: Daily Completed vs Pending
        const { completed, pending, total, date: pieDate } = stats.pie;
        if (pieCompletedEl) pieCompletedEl.textContent = String(completed);
        if (piePendingEl) piePendingEl.textContent = String(pending);
        if (pieSubtitleEl) pieSubtitleEl.textContent = `Tasks on ${pieDate}`;

        if (pieChart) {
            pieChart.destroy();
            pieChart = null;
        }

        if (total === 0) {
            pieCanvas.style.display = 'none';
            if (pieEmptyState) pieEmptyState.hidden = false;
            return;
        }

        pieCanvas.style.display = 'block';
        if (pieEmptyState) pieEmptyState.hidden = true;

        pieChart = new Chart(pieCanvas.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Completed', 'Pending'],
                datasets: [
                    {
                        data: [completed, pending],
                        backgroundColor: [palette.completed, palette.pending],
                        borderColor: palette.surfaceBorder,
                        borderWidth: 3,
                        hoverOffset: 4,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '62%',
                plugins: {
                    legend: {
                        display: false,
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed;
                                const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                                return ` ${ctx.label}: ${val} (${pct}%)`;
                            },
                        },
                    },
                },
            },
        });
    };

    const loadStats = async () => {
        if (!dashboardEl) return;
        const baseUrl = dashboardEl.dataset.statsUrl;
        const days = rangeSelect ? rangeSelect.value : '7';
        const selectedDate = pieDateInput ? pieDateInput.value : '';
        const params = new URLSearchParams({ days });
        if (selectedDate) {
            params.set('date', selectedDate);
        }

        try {
            const response = await fetch(`${baseUrl}?${params.toString()}`);
            if (!response.ok) return;
            const stats = await response.json();
            renderCharts(stats);
        } catch (err) {
            // Keep UI functional even if stats request fails
        }
    };

    if (dashboardEl) {
        loadStats();
        if (rangeSelect) {
            rangeSelect.addEventListener('change', loadStats);
        }
        if (pieDateInput) {
            pieDateInput.addEventListener('change', loadStats);
        }
    }

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const activeTheme = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
            const nextTheme = activeTheme === 'dark' ? 'light' : 'dark';
            root.setAttribute('data-theme', nextTheme);
            try {
                localStorage.setItem('taskflow-theme', nextTheme);
            } catch (e) {
                // Ignore storage errors in restricted contexts
            }
            syncToggleState(nextTheme);
            if (lastStats) {
                renderCharts(lastStats);
            }
        });
    }
});
