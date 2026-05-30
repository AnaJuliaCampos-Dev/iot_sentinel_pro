class Sensor {
    constructor(nome, tipo, valor) {
        this.nome = nome;
        this.tipo = tipo; 
        this.valor = Number(valor);
    }

    obterStatus() {
        const v = this.valor;
        switch (this.tipo) {
            case 'TEMPERATURA':
                if (v > 50) {
                    return 'CRÍTICO';
                } else {
                    return 'NORMAL';
                }
            case 'PRESSAO':
                if (v > 100) {
                    return 'CRÍTICO';
                } else {
                    return 'NORMAL';
                }
            case 'UMIDADE':
                if (v < 30 || v > 80) {
                    return 'CRÍTICO';
                } else {
                    return 'NORMAL';
                }
            default:
                return 'NORMAL';
        }
    }
}

let listaSensores = [];
let chartInstance = null;

const sensorForm = document.getElementById('sensorForm');
const cardsGrid = document.getElementById('cardsGrid');

document.addEventListener('DOMContentLoaded', function() {
    carregarLocalStorage();
    inicializarGrafico();
    renderizarPainel();

    const toggleSidebarBtn = document.getElementById('toggleSidebar');
    const floatingMenuBtn = document.getElementById('floatingMenuBtn');
    const dashboardContainer = document.getElementById('dashboardContainer');

    if (toggleSidebarBtn && dashboardContainer) {
        toggleSidebarBtn.addEventListener('click', function() {
            dashboardContainer.classList.add('sidebar-hidden');
        });
    }

    if (floatingMenuBtn && dashboardContainer) {
        floatingMenuBtn.addEventListener('click', function() {
            dashboardContainer.classList.remove('sidebar-hidden');
        });
    }
});

function salvarLocalStorage() {
    const dadosConvertidos = JSON.stringify(listaSensores);
    localStorage.setItem('sentinel_devices_solo', dadosConvertidos);
}

function carregarLocalStorage() {
    const dadosLocais = localStorage.getItem('sentinel_devices_solo');
    if (dadosLocais) {
        const objetosBrutos = JSON.parse(dadosLocais);
        listaSensores = objetosBrutos.map(function(obj) {
            return new Sensor(obj.nome, obj.tipo, obj.valor);
        });
    }
}

function adicionarSensor(evento) {
    evento.preventDefault(); 

    const inputNome = document.getElementById('sensorNome');
    const selectTipo = document.getElementById('sensorTipo');
    const inputValor = document.getElementById('sensorValor');

    const nome = inputNome.value.trim();
    const tipo = selectTipo.value;
    const valor = parseFloat(inputValor.value);

    const novoSensor = new Sensor(nome, tipo, valor);
    listaSensores.push(novoSensor);

    salvarLocalStorage();
    sensorForm.reset();
    inputNome.focus();

    renderizarPainel();
}

sensorForm.addEventListener('submit', adicionarSensor);

function calcularMediasCategorias() {
    const categorias = ['TEMPERATURA', 'PRESSAO', 'UMIDADE'];

    return categorias.map(function(categoriaAtual) {
        
        const sensoresFiltrados = listaSensores.filter(function(sensor) {
            return sensor.tipo === categoriaAtual;
        });

        if (sensoresFiltrados.length === 0) {
            return 0;
        }

        const somaTotal = sensoresFiltrados.reduce(function(acumulador, sensor) {
            return acumulador + sensor.valor;
        }, 0);

        const resultadoMedia = somaTotal / sensoresFiltrados.length;
        return parseFloat(resultadoMedia.toFixed(2));
    });
}

function renderizarPainel() {
    cardsGrid.innerHTML = ''; 

    const unidades = {
        'TEMPERATURA': '°C',
        'PRESSAO': ' Bar',
        'UMIDADE': '%'
    };

    listaSensores.forEach(function(sensor, index) {
        const status = sensor.obterStatus();
        const unidade = unidades[sensor.tipo] || '';
        const ehCritico = (status === 'CRÍTICO');

        const card = document.createElement('div');
        
        if (ehCritico) {
            card.className = 'sensor-card critico-active';
        } else {
            card.className = 'sensor-card';
        }

        card.innerHTML = `
            <div class="card-header">
                <span class="card-type-label">${sensor.tipo} // STATUS</span>
                <button class="delete-card-btn" data-id="${index}" title="Excluir Ativo">×</button>
            </div>
            <div class="card-title">${sensor.nome.toUpperCase()}</div>
            <div class="card-value">
                ${sensor.valor.toLocaleString('pt-BR')}<span>${unidade}</span>
            </div>
            <div class="status-bar-container">
                <div class="status-fill"></div>
            </div>
        `;

        cardsGrid.appendChild(card);
    });

    adicionarEventosDeExclusao();
    
    atualizarDadosGrafico();
}

function adicionarEventosDeExclusao() {
    const botoesExcluir = document.querySelectorAll('.delete-card-btn');
    
    botoesExcluir.forEach(function(botao) {
        botao.addEventListener('click', function() {
            const indiceAlvo = botao.getAttribute('data-id');
            
            listaSensores.splice(indiceAlvo, 1); 
            salvarLocalStorage();               
            renderizarPainel();                
        });
    });
}

function inicializarGrafico() {
    const ctx = document.getElementById('chartMedias').getContext('2d');
    
    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['TEMPERATURA (°C)', 'PRESSÃO (BAR)', 'UMIDADE (%)'],
            datasets: [{
                label: 'MÉDIA OPERACIONAL',
                data: [0, 0, 0],
                backgroundColor: [
                    'rgba(188, 0, 221, 0.4)',
                    'rgba(255, 0, 127, 0.4)',
                    'rgba(0, 255, 204, 0.3)'
                ],
                borderColor: ['#bc00dd', '#ff007f', '#00ffcc'],
                borderWidth: 2,
                barThickness: 45,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#171926' },
                    ticks: { color: '#646b7c', font: { size: 10, weight: '600' } }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#646b7c', font: { size: 11, weight: '700' } }
                }
            }
        }
    });
}

function atualizarDadosGrafico() {
    if (chartInstance) {
        chartInstance.data.datasets[0].data = calcularMediasCategorias();
        chartInstance.update();
    }
}