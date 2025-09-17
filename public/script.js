// Substitua isso pela configuração do seu projeto Firebase!
const firebaseConfig = {
    apiKey: "SUA_API_KEY",
    authDomain: "SEU_AUTH_DOMAIN",
    projectId: "SEU_PROJECT_ID",
    storageBucket: "SEU_STORAGE_BUCKET",
    messagingSenderId: "SEU_MESSAGING_SENDER_ID",
    appId: "SEU_APP_ID"
};

// Inicializa o Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// --- LÓGICA DAS CATEGORIAS DEPENDENTES ---
const categoriasDados = {
    "Incidente": {
        "Hardware": ["Computador", "Impressora", "Rede", "Telefonia"],
        "Software": ["Sistema Operacional", "Pacote Office", "Sistema Interno", "E-mail"]
    },
    "Requisição": {
        "Acesso": ["Criação de Usuário", "Reset de Senha", "Acesso a Pasta"],
        "Equipamento": ["Novo Mouse", "Novo Teclado", "Novo Monitor"],
        "Software": ["Instalação de Programa"]
    }
};

const tipoSelect = document.getElementById('tipo');
const categoriaSelect = document.getElementById('categoria');
const subcategoriaSelect = document.getElementById('subcategoria');

// Preenche o campo Tipo
Object.keys(categoriasDados).forEach(tipo => {
    tipoSelect.innerHTML += `<option value="${tipo}">${tipo}</option>`;
});

tipoSelect.addEventListener('change', () => {
    const tipoSelecionado = tipoSelect.value;
    categoriaSelect.innerHTML = '<option value="">Selecione...</option>';
    subcategoriaSelect.innerHTML = '<option value="">Selecione a Categoria...</option>';

    if (tipoSelecionado) {
        Object.keys(categoriasDados[tipoSelecionado]).forEach(categoria => {
            categoriaSelect.innerHTML += `<option value="${categoria}">${categoria}</option>`;
        });
    }
});

categoriaSelect.addEventListener('change', () => {
    const tipoSelecionado = tipoSelect.value;
    const categoriaSelecionada = categoriaSelect.value;
    subcategoriaSelect.innerHTML = '<option value="">Selecione...</option>';

    if (tipoSelecionado && categoriaSelecionada) {
        categoriasDados[tipoSelecionado][categoriaSelecionada].forEach(subcategoria => {
            subcategoriaSelect.innerHTML += `<option value="${subcategoria}">${subcategoria}</option>`;
        });
    }
});

// --- LÓGICA PRINCIPAL DO FORMULÁRIO ---
const formChamado = document.getElementById('form-chamado');

formChamado.addEventListener('submit', async (e) => {
    e.preventDefault();

    // 1. Gerar o próximo número de ticket (de forma segura)
    const contadorRef = db.collection('metadados').doc('contadorChamados');
    let proximoTicket;

    await db.runTransaction(async (transaction) => {
        const doc = await transaction.get(contadorRef);
        if (!doc.exists) {
            proximoTicket = 1;
        } else {
            proximoTicket = doc.data().numeroAtual + 1;
        }
        transaction.set(contadorRef, { numeroAtual: proximoTicket });
    });

    // 2. Coletar dados do formulário
    const chamado = {
        ticket: proximoTicket,
        solicitante: document.getElementById('solicitante').value,
        departamento: document.getElementById('departamento').value,
        tipo: document.getElementById('tipo').value,
        categoria: document.getElementById('categoria').value,
        subcategoria: document.getElementById('subcategoria').value,
        descricao: document.getElementById('descricao').value,
        data: new Date() // Salva a data e hora completa
    };

    // 3. Salvar no Firestore
    try {
        await db.collection('chamados').add(chamado);
        alert(`Chamado Nº ${proximoTicket} salvo com sucesso!`);
        formChamado.reset();
        carregarChamados(); // Atualiza a tabela
    } catch (error) {
        console.error("Erro ao salvar chamado: ", error);
        alert("Ocorreu um erro ao salvar o chamado.");
    }
});

// --- LÓGICA DE RELATÓRIOS ---
const btnBuscar = document.getElementById('btn-buscar');
const corpoTabela = document.getElementById('corpo-tabela');
let chamadosFiltrados = []; // Armazena os dados atuais da tabela

async function carregarChamados() {
    const mes = parseInt(document.getElementById('mes').value);
    const ano = parseInt(document.getElementById('ano').value);

    // Calcula o primeiro e o último dia do mês/ano selecionado
    const dataInicio = new Date(ano, mes - 1, 1);
    const dataFim = new Date(ano, mes, 0, 23, 59, 59);

    corpoTabela.innerHTML = '<tr><td colspan="7">Carregando...</td></tr>';
    
    try {
        const querySnapshot = await db.collection('chamados')
            .where('data', '>=', dataInicio)
            .where('data', '<=', dataFim)
            .orderBy('data', 'desc')
            .get();

        chamadosFiltrados = []; // Limpa o array
        corpoTabela.innerHTML = ''; // Limpa a tabela

        if (querySnapshot.empty) {
            corpoTabela.innerHTML = '<tr><td colspan="7">Nenhum chamado encontrado para este período.</td></tr>';
            return;
        }

        querySnapshot.forEach(doc => {
            const data = doc.data();
            chamadosFiltrados.push(data); // Adiciona ao array para exportação

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.ticket}</td>
                <td>${data.data.toDate().toLocaleString('pt-BR')}</td>
                <td>${data.solicitante}</td>
                <td>${data.departamento}</td>
                <td>${data.tipo}</td>
                <td>${data.categoria}</td>
                <td>${data.descricao}</td>
            `;
            corpoTabela.appendChild(tr);
        });
    } catch (error) {
        console.error("Erro ao buscar chamados: ", error);
        corpoTabela.innerHTML = '<tr><td colspan="7">Erro ao carregar os dados.</td></tr>';
    }
}

btnBuscar.addEventListener('click', carregarChamados);

// --- LÓGICA DE EXPORTAÇÃO ---
const btnExportCSV = document.getElementById('btn-export-csv');
const btnExportPDF = document.getElementById('btn-export-pdf');

btnExportCSV.addEventListener('click', () => {
    if (chamadosFiltrados.length === 0) {
        alert("Não há dados para exportar. Busque os chamados primeiro.");
        return;
    }

    const headers = ['Ticket', 'Data', 'Solicitante', 'Departamento', 'Tipo', 'Categoria', 'Subcategoria', 'Descrição'];
    let csvContent = "data:text/csv;charset=utf-8," + headers.join(";") + "\n";

    chamadosFiltrados.forEach(chamado => {
        const dataFormatada = chamado.data.toDate().toLocaleString('pt-BR');
        const row = [
            chamado.ticket,
            `"${dataFormatada}"`,
            chamado.solicitante,
            chamado.departamento,
            chamado.tipo,
            chamado.categoria,
            chamado.subcategoria,
            `"${chamado.descricao.replace(/"/g, '""')}"` // Trata aspas na descrição
        ];
        csvContent += row.join(";") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `relatorio_chamados_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

btnExportPDF.addEventListener('click', () => {
    if (chamadosFiltrados.length === 0) {
        alert("Não há dados para exportar. Busque os chamados primeiro.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.text("Relatório de Chamados", 14, 16);
    
    const tableColumn = ["Ticket", "Data", "Solicitante", "Departamento", "Descrição"];
    const tableRows = [];

    chamadosFiltrados.forEach(chamado => {
        const ticketData = [
            chamado.ticket,
            chamado.data.toDate().toLocaleDateString('pt-BR'),
            chamado.solicitante,
            chamado.departamento,
            chamado.descricao.substring(0, 30) + '...' // Limita a descrição para caber
        ];
        tableRows.push(ticketData);
    });

    doc.autoTable(tableColumn, tableRows, { startY: 20 });
    doc.save(`relatorio_chamados_${Date.now()}.pdf`);
});


// Carrega os chamados do mês atual ao iniciar
window.onload = () => {
    const hoje = new Date();
    document.getElementById('mes').value = hoje.getMonth() + 1;
    document.getElementById('ano').value = hoje.getFullYear();
    carregarChamados();
};