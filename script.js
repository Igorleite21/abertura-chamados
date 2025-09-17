// --- Categorias ---

importar { createClient } de '@supabase/supabase-js'   

const supabaseUrl = 'https://kmsfykyehzoeyqdmnzjh.supabase.co' 
const supabaseKey = processo . env . SUPABASE_KEY
const supabase = createClient ( supabaseUrl , supabaseKey ) 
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

    // --- Dados armazenados localmente ---
    let chamados = JSON.parse(localStorage.getItem("chamados") || "[]");

    function salvarChamados() {
      localStorage.setItem("chamados", JSON.stringify(chamados));
    }

    // --- Lógica do formulário ---
    const formChamado = document.getElementById('form-chamado');
    formChamado.addEventListener('submit', (e) => {
      e.preventDefault();

      const proximoTicket = chamados.length > 0 ? chamados[chamados.length-1].ticket + 1 : 1;

      const chamado = {
        ticket: proximoTicket,
        solicitante: document.getElementById('solicitante').value,
        departamento: document.getElementById('departamento').value,
        tipo: tipoSelect.value,
        categoria: categoriaSelect.value,
        subcategoria: subcategoriaSelect.value,
        descricao: document.getElementById('descricao').value,
        data: new Date().toISOString()
      };

      chamados.push(chamado);
      salvarChamados();
      alert(`Chamado Nº ${proximoTicket} salvo com sucesso!`);
      formChamado.reset();
      carregarChamados();
    });

    // --- Relatórios ---
    const corpoTabela = document.getElementById('corpo-tabela');
    function carregarChamados() {
      const mes = parseInt(document.getElementById('mes').value);
      const ano = parseInt(document.getElementById('ano').value);

      corpoTabela.innerHTML = "";
      const filtrados = chamados.filter(c => {
        const d = new Date(c.data);
        return d.getMonth() + 1 === mes && d.getFullYear() === ano;
      });

      if (filtrados.length === 0) {
        corpoTabela.innerHTML = '<tr><td colspan="8">Nenhum chamado encontrado</td></tr>';
        return;
      }

      filtrados.forEach(c => {
        const d = new Date(c.data).toLocaleString("pt-BR");
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${c.ticket}</td>
          <td>${d}</td>
          <td>${c.solicitante}</td>
          <td>${c.departamento}</td>
          <td>${c.tipo}</td>
          <td>${c.categoria}</td>
          <td>${c.subcategoria}</td>
          <td>${c.descricao}</td>
        `;
        corpoTabela.appendChild(tr);
      });
    }

    document.getElementById("btn-buscar").addEventListener("click", carregarChamados);

    // --- Exportar CSV ---
    document.getElementById("btn-export-csv").addEventListener("click", () => {
      if (chamados.length === 0) return alert("Nenhum chamado para exportar.");
      const headers = ["Ticket","Data","Solicitante","Departamento","Tipo","Categoria","Subcategoria","Descrição"];
      let csv = headers.join(";") + "\n";
      chamados.forEach(c => {
        const d = new Date(c.data).toLocaleString("pt-BR");
        csv += [c.ticket, d, c.solicitante, c.departamento, c.tipo, c.categoria, c.subcategoria, `"${c.descricao}"`].join(";") + "\n";
      });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `relatorio_chamados.csv`;
      link.click();
    });

    // Carregar mês atual
    window.onload = () => {
      const hoje = new Date();
      document.getElementById('mes').value = hoje.getMonth() + 1;
      document.getElementById('ano').value = hoje.getFullYear();
      carregarChamados();
    }
