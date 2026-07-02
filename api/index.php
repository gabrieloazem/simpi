<?php

// ==============================================================
// Evitar Erro de CORS ( Chrome / Firefox )
// ==============================================================
header("Access-Control-Allow-Origin: *"); // Permite qualquer domínio
header("Access-Control-Allow-Methods: GET, POST, OPTIONS"); // Métodos permitidos
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, User-Agent"); // Permite 'User-Agent' nos cabeçalhos

// Verificar se a requisição é do tipo OPTIONS (preflight request)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    // Responde com 204 No Content, que é o esperado para uma requisição OPTIONS
    http_response_code(204);
    exit(); // Finaliza a execução aqui para que a requisição real não seja processada
}

// ==============================================================
// Resultado no formatado
// ==============================================================
header("Content-Type: application/json; charset=utf-8");

// ==============================================================
// Gravar Falhas
// ==============================================================
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

require_once __DIR__ . '/config/database.php';

$database = new Database();
$pdo = $database->getConnection();


function converter_data_database_para_normal($data) {
    // Cria um objeto DateTime a partir do formato original
    $d = DateTime::createFromFormat('Y-m-d', $data);
    
    // Verifica se a data é válida
    if ($d && $d->format('Y-m-d') === $data) {
        return $d->format('d/m/Y');
    }
    
    return "Data inválida";
}

function mostrar_sql_final(string $query, array $params, PDO $pdo): string {

    // Primeiro substitui nomes (:param)
    $query = preg_replace_callback('/(:[a-zA-Z0-9_]+)/', function($m) use (&$params, $pdo) {
        $key = $m[1];
        if (!array_key_exists($key, $params)) return $m[0];

        $val = $params[$key];
        unset($params[$key]); // remove para não interferir nos posicionais

        if ($val === null) return 'NULL';
        return $pdo->quote((string)$val);
    }, $query);

    // Agora substitui '?' sequencialmente
    foreach ($params as $val) {
        $replace = $val === null ? 'NULL' : $pdo->quote((string)$val);
        $query = preg_replace('/\?/', $replace, $query, 1);
    }

    return $query;
}

function contar_registros(string $sql, array $parametros, PDO $pdo, bool $debug = false) {
    
    // Debug: apenas mostra a query final sem executar
    if ($debug) {
        // Se você quer mostrar o SQL final com placeholders substituídos
        // ou simplesmente a query já pronta
        $sql_final = mostrar_sql_final($sql, $parametros, $pdo);

        echo json_encode([
            "debug" => $sql_final
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Preparar e executar a query
    $stmt = $pdo->prepare($sql);
    $stmt->execute($parametros);

    // Retornar o valor da primeira coluna (COUNT(*))
    return (int) ($stmt->fetchColumn() ?? 0);
}

function mostrar_elementos_da_lista(array $itens): string {
    return "'" . implode("','", $itens) . "'";
}

function executar_sql(string $sql, array $parametros, PDO $pdo, bool $debug = false) {

    // ===================================================
    // 1) Sempre grava o SQL bruto + parâmetros ANTES de executar
    // ===================================================
    // log_sql_db("$sql", $parametros);

    // ===================================================
    // 2) Se debug ativo → apenas gerar e retornar o SQL final
    // ===================================================
    if ($debug) {
    
        $sql_final = mostrar_sql_final($sql, $parametros, $pdo);
    
        echo json_encode([
            "debug"   => $sql_final
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
        exit;
    }

    // ===================================================
    // 3) Executar o SQL normalmente
    // ===================================================
    try {

        $stmt = $pdo->prepare($sql);
        $stmt->execute($parametros);

    } catch (Throwable $e) {

        $sql_montado = mostrar_sql_final($sql, $parametros, $pdo);

        /* log_sql_db(
            "❌ ERRO AO EXECUTAR\nSQL FINAL: $sql_montado\nERRO: " . $e->getMessage(),
            $parametros
        );
        */

        throw $e;
    }

    // ===================================================
    // 4) Buscar resultados
    // ===================================================
    if (stripos(trim($sql), 'select') === 0) {
        $dados = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } else {
        $dados = ['linhas_afetadas' => $stmt->rowCount()];
    }

    return [$dados, null];
}

function montar_in($valor) {

    // Se vier JSON: "[1,2,3]"
    if (is_string($valor)) {
        $dec = json_decode($valor, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            $valor = $dec;
        }
    }

    // Se não for array, vira array vazio
    if (!is_array($valor)) {
        return '';
    }

    // Força todos os valores a inteiros por segurança
    $valor = array_map('intval', $valor);

    // Remove valores inválidos
    $valor = array_filter($valor, fn($v) => $v > 0);

    // Se vazio, retorna string vazia
    if (empty($valor)) {
        return '';
    }

    return implode(',', $valor); // Ex: "1,2,3"
}


function montar_in_texto($valor) {

    if (is_string($valor)) {
        $dec = json_decode($valor, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            $valor = $dec;
        }
    }

    if (!is_array($valor)) {
        return '';
    }

    // Limpa e mantém apenas strings
    $valor = array_map('strval', $valor);
    $valor = array_filter($valor, fn($v) => trim($v) !== '');

    if (empty($valor)) {
        return '';
    }

    // Coloca aspas
    $valor = array_map(fn($v) => "'" . addslashes($v) . "'", $valor);

    return implode(',', $valor); // "'SUBHUE','SUBPAV'"
}

// ==============================================================
// Criptografia
// ==============================================================
$chave = 'untitled' ;

function criptografar($texto, $chave){
    $cifra = "aes-128-ecb";
    return openssl_encrypt($texto, $cifra, $chave, 0);
}

function descriptografar($texto_criptografado, $chave) {
    $cifra = "aes-128-ecb"; 
    return openssl_decrypt($texto_criptografado, $cifra, $chave, 0);
}

function sendResponse($data) {
    echo json_encode([
        'data' => $data,
        'error' => null
    ]);
    exit;
}

function sendError($erro) {
    echo json_encode([
        'data' => [],
        'error' => $erro
    ]);
    exit;
}

try {
    date_default_timezone_set('America/Sao_Paulo');
    $data_atual = date('Y-m-d'); // Formato para o MySQL: 2026-04-13
    $hora_atual = date('H:i:s'); // Formato: 08:57:00
    
    // ==============================================================
    // Variaveis dos Resultados
    // ==============================================================
    $dados = [];
    $total = 0;
    
    $filtros_sql = [];
    
    // ==============================================================
    // Captura os dados recebidos
    // ==============================================================
    // 1. Verifica se os dados vieram camuflados (pelo Python ou JS novo)
    if (isset($_POST['dados_camuflados'])) {
        $decodificado = base64_decode($_POST['dados_camuflados']);
        $input = json_decode($decodificado, true);
    } 
    // 2. Fallback para o modo antigo (JSON direto no corpo)
    else {
        $input = json_decode(file_get_contents("php://input"), true);
    }

    $fluxo = $input['fluxo'] ?? $_GET['fluxo'] ?? '';
    $sql = $input['sql'] ?? '';
    $id = $input['id'] ?? '';
    $processo = $input['processo'] ?? '';
    $valor = $input['valor'] ?? '';
    $gerencia = $input['gerencia'] ?? '';
    $data = $input['data'] ?? '';
    $etapa = $input['etapa'] ?? '';
    $dataInicio = $input['dataInicio'] ?? '';
    $dataFinal = $input['dataFinal'] ?? '';
    $usuario = $input['usuario'] ?? '';
    $senha = $input['senha'] ?? '';
    $valor = $input['valor'] ?? '';
    
    $setor = $input['setor'] ?? '';
    $cargo = $input['cargo'] ?? '';
    $matricula = $input['matricula'] ?? '';
    $email = $input['email'] ?? '';
    $gerencia = $input['gerencia'] ?? '';
    $carga = $input['carga'] ?? '';
    
    $codigo_sigma = $input['codigo_sigma'] ?? '';
    
    $detalhamento = $input['detalhamento'] ?? '' ;
    
    $data = $input['data'] ?? '';
    
    $tipo = $input['tipo'] ?? '';
    $ata = $input['ata'] ?? '';
    $pregao = $input['pregao'] ?? '';
    $processo = $input['processo'] ?? '';
    $objeto = $input['objeto'] ?? '';
    $itens = $input['itens'] ?? '';
    
    // Mapeamento dos campos vindos do Frontend
    $anotacoes            = $input['anotacoes'] ?? '';
    $tipo                 = $input['tipo'] ?? ''; // Note que no JS você usa 'tipo'
    $fluxo_processo       = $input['fluxo_processo'] ?? '';
    $objeto               = $input['objeto'] ?? '';
    $data_autuacao        = $input['data_autuacao'] ?? '';
    $data_prevista        = $input['data_prevista'] ?? '';
    $pca                  = $input['pca'] ?? '';
    $pesquisa_finalizada  = $input['pesquisa'] ?? '';
    $passou_pg            = $input['passou_pg'] ?? '';
    $etapa_atual          = $input['etapa'] ?? '';
    $carga                = $input['carga'] ?? '';
    $desde                = $input['desde'] ?? '';
    $pe                   = $input['pregao'] ?? '';
    $licitacao_realizacao  = $input['realizacao'] ?? '';
    $fase_interna          = $input['fase_interna'] ?? '';
    $primeira_homologacao  = $input['primeira_homologacao'] ?? '';
    $fase_externa         = $input['fase_externa'] ?? '';
    $etapa                = $input['etapas_registradas'] ?? '';
    $artigo               = $input['artigo'] ?? '';
    $usuario              = $input['usuario'] ?? '';
    $analista_responsavel = $input['analista_responsavel'] ?? '';
    $analista_revisao     = $input['analista_revisor'] ?? '';
    $itens_quantidade     = $input['itens_quantidade'] ?? '';
    $itens_prorrogados    = $input['itens_prorrogados'] ?? '';
    $data_conclusao_total = $input['data_conclusao_total'] ?? '';
    $processo_prorrogacao = $input['processo_prorrogacao'] ?? '';
    $quantidade_itens_mapa = $input['quantidade_itens_mapa'] ?? '';
    $valor_total_estimado = $input['valor_total_estimado'] ?? '';

    $tipo = $input['tipo'] ?? '';
    $sql  = $input['sql'] ?? '';
    
    $analista_revisor = $input['analista_revisor'] ?? '';
    
    $mensagem = $input['mensagem'] ?? '';
    
    // ==============================================================
    // Dados Insuficientes
    // ==============================================================
    if (empty($fluxo)) {
        echo json_encode(["erro" => "Fluxo não informado !"]);
        exit;
    }

    if($fluxo == 'select'){
        $stmt = $pdo->query("SELECT $sql");
        $dados = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($dados);
        exit ;
    }

    if($fluxo == 'update' || $fluxo == 'insert' || $fluxo == 'delete'  ){
        $tipoAjustado = str_ireplace('sql', '', $tipo);
        $result = $pdo->exec(trim("$tipoAjustado $sql")); 
        echo json_encode([
            "ok" => true, 
            "sucesso" => true, 
            "linhas_afetadas" => $result
        ]);
        exit;
    }
    
    if($fluxo == 'sql'){
        [$dados] = executar_sql($sql, [], $pdo);
    }
    

    if($fluxo == 'obterProcessosSEI'){
        $sql = "
            SELECT 
                id,
                numero,
                etapa_atual,
                desde2,
                carga
            FROM cla_processos
            WHERE ( migradoSei = 'S'
            OR migradoSEI = 'SIM' )
            ORDER BY id DESC
        ";
        
        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }

    if($fluxo == 'processos'){
        $sql = "
            SELECT numero AS processo 
            FROM cla_processos 
            ORDER BY id ASC
        ";

        $stmt = $pdo->query($sql);
        $dados = $stmt->fetchAll();
        sendResponse($dados) ;
    }

    if($fluxo == 'usuario'){
        $id = $input['id'] ?? '';

        $sql = "
            SELECT *
            FROM usuarios
            WHERE id = ?
        ";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([$id]);
        $dados = $stmt->fetchAll();
        sendResponse($dados) ;
    }

    if($fluxo == 'logar'){
        $user = $input['user'] ?? '';
        $password = $input['password'] ?? '';
        
        $sql = "
            SELECT 
                id, setor 
            FROM usuarios 
            WHERE login = ?
            AND senha = ?
            AND sistema = 'SIMP'
            AND permissao = 'S'
        ";  

        $parametros = [
            $user,
            $password
        ];
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user, $password]);
        $dados = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if($dados){
            sendResponse($dados) ;
        }
        else{
            sendError('Erro') ;
        }
    }
    

    if($fluxo == 'auth'){
        $id = $input['id'] ?? '';
        
        $sql = "
            SELECT 
                id 
            FROM usuarios 
            WHERE id = ?
            AND sistema = 'SIMP'
            AND permissao = 'S'
        ";  

        $parametros = [
            $id
        ];
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$id]);
        $dados = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if($dados){
            sendResponse(true) ;
        }
        else{
            sendError(401) ;
        }
    }

    if($fluxo == 'obterProcessosRIO'){
        $sql = "
            SELECT 
                id,
                numero
            FROM cla_processos
            WHERE migradoSei = ''
            AND sistema <> 'E'
            ORDER BY id DESC
        ";
        
        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    if($fluxo == 'obterProcessoRIO'){
        $sql = "
            SELECT
              id,
              objeto,
              data_autuacao,
              carga,
              desde2,
              etapa_atual,
              usuario
            from cla_processos
            WHERE numero = ?
        ";
        
        $parametros = [
            $processo
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    if($fluxo == 'obterTempoAnteriorEtapa'){
        $sql = "
          SELECT SUM(DATEDIFF(data_fim, data_inicio)) AS etapa_tempo_anterior 
          from cla_processo_etapas 
          where key_processo = ? 
          AND key_etapa = ? 
          AND data_fim is not NULL
        ";
        
        $parametros = [
          $processo,
          $etapa
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    if($fluxo == 'obterAtas'){
        $sql = "
            SELECT
                data, 
                tipo, 
                ata, 
                pregao, 
                processo, 
                objeto, 
                itens
            FROM cla_diario_oficial_atas
            WHERE data >= ?
            AND data <= ?
            ORDER BY data ASC
        ";
        
        $parametros = [
            $dataInicio,
            $dataFinal
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }


    if($fluxo == 'obterProcessosCamila'){
        $sql = "
            SELECT
                numero,
                responsavel,
            FROM cla_processos
            WHERE responsavel <> ''
        ";
        
        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obterProcessosCamila2'){
        $sql = "
            SELECT
                numero,
                responsavel,
                finalizado
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
        ";
        
        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obterIndicadoresGerencias'){
        $sql = "
            SELECT
                *
            FROM claGerencias
            WHERE data = ?
            AND gerencia = ?
        ";
        
        $parametros = [
            $data,
            $gerencia
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    if($fluxo == 'atualizarlicitatoriosAndamento'){
        $sql = "
            UPDATE claGerencias SET
                licitatoriosAndamento = ?
            WHERE data = ?
            AND gerencia = ?
        ";
        
        $parametros = [
            $valor,
            $data,
            $gerencia
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }

    // OK
    if($fluxo == 'obterPDF'){
        
        $sql = "
            SELECT
                data,
                tipo,
                categoriaItem,
                numeroGrupo,
                unidade,
                conteudo
            FROM gipe_pdf
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_datas'){
        $dados = [
            'data_atual' => $data_atual,
            'hora_atual' => $hora_atual
        ];
    }
    
    // Endpoint
    if($fluxo == 'aceitou_termo'){
        
        $sql = "
            UPDATE usuarios SET 
                termo = 'S' 
            WHERE login = ? ;
            
            INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES 
            (?,'${data_atual}','${hora_atual}','Aceitou o Termo de Privacidade') ;
        ";  

        $parametros = [
            $usuario,
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    // Endpoint
    if($fluxo == 'log_login'){
        
        $sql = "
            `INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES 
            (?,'${data_atual}','${hora_atual}','Acessou o Sistema')`
        ";  

        $parametros = [
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    // Endpoint
    if($fluxo == 'cadastrar'){
        
        $sql = "
            INSERT INTO usuarios (login,senha,setor,permissao,cargo,email,matricula,sistema) VALUES (?,?,?,'N', ?, ?, ?,'SIMP') ;
            INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES (?,'${data_atual}','${hora_atual}','Cadastro') ;
        ";  

        $parametros = [
            $usuario,
            $senha,
            $setor,
            $cargo,
            $email,
            $matricula,
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'autorizar_usuario'){
        
        $sql = "
            update usuarios SET 
                permissao = 'S' 
            WHERE login = ? 
        ";  

        $parametros = [
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'lista_processos_total'){
        
        if ($gerencia) {
            $filtros_sql [] = "AND gerencia = '$gerencia' ";
        }

        if ($carga) {
            $filtros_sql [] = "AND carga = '$carga' ";
        }
        
        $sql = "
            SELECT 
                data_upload,
                numero,
                objeto,
                data_autuacao,
                data_prevista2,
                gerencia,
                statuss,
                pca,
                pesquisa_finalizada,
                passou_pg,
                etapa,
                etapa_atual,
                etapa_status,
                tempo_estimado,
                tempo_decorrido,
                carga,
                desde2,
                pe,
                licitacao_realizacao2,
                fase_interna,
                primeira_homologacao2,
                fase_externa,
                prazo, 
                etapa_atual,
                sistema 
            FROM cla_processos 
            WHERE id > 0
            " . implode("\n", $filtros_sql) . "
            ORDER BY sistema DESC 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'apagar_processo'){
        
        $sql = "
            DELETE FROM cla_processos 
            WHERE id = ? ; 
            
            INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES 
            (?,'${data_atual}','${hora_atual}','Apagou o processo $processo}') ;
        ";  

        $parametros = [
            $id,
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'atualizar_processo'){
        
        $sql = "
            UPDATE cla_processos SET 
                anotacoes = ?, 
                sistema = ?,
                fluxo = ?,
                objeto = ?, 
                data_autuacao = ?, 
                data_prevista2 = ?, 
                gerencia = ?, 
                pca = ?, 
                pesquisa_finalizada = ?, 
                passou_pg = ?, 
                etapa_atual = ?, 
                carga = ?, 
                desde2 = ?, 
                pe = ?, 
                licitacao_realizacao2 = ?, 
                fase_interna = ?, 
                primeira_homologacao2 = ?, 
                fase_externa = ?, 
                etapa = ?, 
                artigo = ?, 
                usuario = ?,
                analista_responsavel = ?,
                analista_revisao = ?,
                itens_quantidade = ?, 
                itens_prorrogados = ?,
                data_conclusao_total = ?,
                processo_prorrogacao = ?,
                quantidade_itens_mapa = ?,
                valor_total_estimado = ?
            WHERE numero = ?
        ";  
        
        if(!$data_autuacao){
            $data_autuacao = NULL ;
        }
        
        if(!$data_prevista){
            $data_prevista = NULL ;
        }
        
        if(!$desde){
            $desde = NULL ;
        }
    
        if(!$licitacao_realizacao){
            $licitacao_realizacao = NULL ;
        }
        
        if(!$primeira_homologacao){
            $primeira_homologacao = NULL ;
        }
        
        if(!$data_conclusao_total){
            $data_conclusao_total = NULL ;
        }
    
        $parametros = [
            $anotacoes,            // 1
            $tipo,                 // 2
            $fluxo_processo,       // 3
            $objeto,               // 4
            $data_autuacao,        // 5
            $data_prevista,        // 6
            $gerencia,             // 7 (Certifique-se que esta variável existe)
            $pca,                  // 8
            $pesquisa_finalizada,  // 9
            $passou_pg,            // 10
            $etapa_atual,          // 11
            $carga,                // 12
            $desde,                // 13
            $pe,                   // 14
            $licitacao_realizacao, // 15
            $fase_interna,         // 16
            $primeira_homologacao, // 17
            $fase_externa,         // 18
            $etapa,                // 19
            $artigo,               // 20
            $usuario,              // 21
            $analista_responsavel, // 22
            $analista_revisao,     // 23
            $itens_quantidade,     // 24
            $itens_prorrogados,    // 25
            $data_conclusao_total, // 26
            $processo_prorrogacao, // 27
            $quantidade_itens_mapa,// 28
            $valor_total_estimado, // 29
            $processo                // 30 (O WHERE no final)
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'log_atualizacao_processo'){
        
        $sql = "
            INSERT INTO cla_registros(pessoa,dataa,hora,acao,detalhamento) VALUES 
            (?,'${data_atual}','${hora_atual}','Atualizou o processo ${processo}','${detalhamento}') ;
        ";  

        $parametros = [
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'atualizar_email_carga'){
        
        $sql = "
            UPDATE cla_cargas SET 
                email = ? 
            WHERE carga = ? ;
            
            INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES 
            (?,'${data_atual}','${hora_atual}','Adicionou o email {$valor} em ${carga}' ) ;
        ";  

        $parametros = [
            $email,
            $carga,
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_emails'){
        
        if ($carga) {
            $filtros_sql [] = "AND carga = '$carga' ";
        }
        
        $sql = "
            SELECT carga, email 
            FROM cla_cargas 
            WHERE id > 0
            " . implode("\n", $filtros_sql) . "
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'apagar_email'){
        
        $sql = "
            UPDATE cla_cargas SET 
                email = ? 
            WHERE carga = ? ;
            
            INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES 
            (?,'${data_atual}','${hora_atual}','Apagou o email $valor em $carga' ) ;
        ";  

        $parametros = [
            $email,
            $carga,
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_lista_cargas'){
        
        $sql = "
            SELECT 
                carga, 
                COUNT(*), 
                sistema,
                etapa_atual
            FROM cla_processos
            WHERE carga <> ''
            AND etapa_atual <> ''
            AND etapa_atual LIKE '%Etapa%'
            AND sistema = 'S'
            GROUP BY carga, sistema
            ORDER BY carga ASC
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'log_alerta_geral'){
        
        $sql = "
            INSERT INTO cla_registros(pessoa,dataa,hora,acao,alerta) VALUES 
            (?,'${data_atual}','${hora_atual}','Alerta ($tipo) ($setor})', '${mensagem}' )
        ";  

        $parametros = [
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'log_alerta_individual'){
        
        $sql = "
            INSERT INTO cla_registros(pessoa,dataa,hora,acao,alerta) VALUES 
            (?,'$data_atual','$hora_atual','Alerta ($tipo) ($carga)', '$mensagem' )
        ";  

        $parametros = [
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo, true);
    }
    
    // Endpoint
    if($fluxo == 'lista_usuarios'){
        
        $sql = "
            SELECT 
                login, 
                setor, 
                cargo 
            FROM usuarios 
            WHERE sistema = 'SIMP' 
            AND teste = 'N' 
            AND permissao = 'S' 
            ORDER BY login ASC 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'adicionar_processo'){
        
        $sql = "
            INSERT INTO cla_processos (
                numero, objeto, sistema, gerencia, pca, etapa, etapa_atual, planilha, cadastro_usuario, cadastro_sistema, cadastro_data
            ) VALUES (
                ?, ?, ?, ?, ?,'','','N', ?,'SIMP','${data_atual}'
            ) ;
            
            INSERT INTO cla_registros(pessoa,dataa,hora,acao) VALUES 
            ( ?,'$data_atual','$hora_atual','Adicionou o processo $processo') ;
        ";  

        $parametros = [
            $processo,
            $objeto,
            $tipo,
            $gerencia,
            $pca,
            $usuario,
            $usuario
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'planilha_kelly'){
        
        $sql = "
            DELETE FROM cla_itens2 ;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_catalogo_gerencias'){
        
        $sql = "
            SELECT 
                ( SELECT COUNT(*) FROM itens WHERE gerencia = 'GAM') AS GAM, 
                ( SELECT COUNT(*) FROM itens WHERE gerencia = 'GAMC') AS GAMC, 
                ( SELECT COUNT(*) FROM itens WHERE gerencia = 'GAMP') AS GAMP, 
                ( SELECT COUNT(*) FROM itens WHERE gerencia = 'GAMJ') AS GAMJ, 
                ( SELECT COUNT(*) FROM itens WHERE gerencia = 'GAS') AS GAS
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_catalogo_atas'){
        
        // Restrição de gerencia
        
        $sql = "
            SELECT 
                ( SELECT COUNT(*) FROM itens WHERE ata <> '' AND (statuss LIKE '%VIGENTE%' OR prorrogacao_item_status LIKE '%VIGENTE%' )  ) AS atas_vigentes, 
                ( SELECT COUNT(*) FROM itens WHERE ata <> '' AND statuss LIKE '%EXPIRADO%' AND prorrogacao_item_status NOT LIKE '%VIGENT%'  ) AS atas_expiradas,
                ( SELECT COUNT(*) FROM itens WHERE ata <> '' AND statuss LIKE '%EXPIRADO%' AND prorrogacao_item_status LIKE '%VIGENT%'  ) AS atas_expiradas_falsa
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_catalogo_sem_ata'){
        
        $sql = "
            SELECT
                ( SELECT COUNT(*) FROM itens WHERE ( ata = '' OR ata = '-' ) AND ano = '2023' ) AS r2023,
                ( SELECT COUNT(*) FROM itens WHERE ( ata = '' OR ata = '-' ) AND ano = '2024' ) AS r2024,
                ( SELECT COUNT(*) FROM itens WHERE ( ata = '' OR ata = '-' ) AND ano = '2025' ) AS r2025,
                ( SELECT COUNT(*) FROM itens WHERE ( ata = '' OR ata = '-' ) AND ano = '2026' ) AS r2026,
                ( SELECT COUNT(*) FROM itens WHERE ( ata = '' OR ata = '-' ) AND ano = '0' ) AS r0 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_catalogo_vigencia_itens'){
        
        $sql = "
            SELECT
                (SELECT count(*) FROM itens WHERE statuss LIKE '%VIGENTE%' ) AS vigentes,
                (SELECT count(*) FROM itens WHERE ( statuss LIKE '%EXPIRADO%' AND prorrogacao_item_status NOT LIKE '%VIGENTE%') ) AS expirados
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_catalogo_atas_vencer'){
        
        $sql = "
            SELECT
                ( SELECT COUNT(*) FROM itens WHERE statuss LIKE '%VIGENTE%' AND ata_termino_dias > 0 AND ata_termino_dias < 30 ) AS r1, 
                ( SELECT COUNT(*) FROM itens WHERE statuss LIKE '%VIGENTE%' AND ata_termino_dias >= 30 AND ata_termino_dias < 60 ) AS r2, 
                ( SELECT COUNT(*) FROM itens WHERE statuss LIKE '%VIGENTE%' AND ata_termino_dias >= 60 AND ata_termino_dias < 90 ) AS r3,
                ( SELECT COUNT(*) FROM itens WHERE statuss LIKE '%VIGENTE%' AND ata_termino_dias >= 90 AND ata_termino_dias < 120 ) AS r4, 
                ( SELECT COUNT(*) FROM itens WHERE statuss LIKE '%VIGENTE%' AND ata_termino_dias >= 120 AND ata_termino_dias < 150 ) AS r5, 
                ( SELECT COUNT(*) FROM itens WHERE statuss LIKE '%VIGENTE%' AND ata_termino_dias >= 150 AND ata_termino_dias < 180 ) AS r6
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'gerar_excel_registros_catalogo'){
        
        $sql = "
            SELECT 

                gerencia,
                codigo_sigma,
                codigo_br,
                especificacao,
                ata,
                pregao,
                preco,
                quantidade,
                cota,
                empresa,
                processo,
                item_vigencia,
                ata_termino,
                prorrogacao,
                prorrogacao_processo,
                processo_andamento1,
                processo_andamento_status1
             

            FROM itens
            WHERE id > 0
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_etapas'){
        
        $sql = "
            SELECT 
                numero, 
                etapa_atual 
            FROM cla_processos
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'apagar_item'){
        
        $sql = "
            DELETE FROM itens WHERE id = ?
        ";  

        $parametros = [
            $id
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'apagar_item'){
        
        $sql = "
            DELETE FROM itens WHERE id = ?
        ";  

        $parametros = [
            $id
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_id_ultimo_item_gerencia'){
        
        $sql = "
            SELECT max(id_sistema) AS ultimo 
            from itens WHERE gerencia = ? 
        ";  

        $parametros = [
            $gerencia
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_dados_item'){
        
        $sql = "
            SELECT 
                especificacao, ata, pregao 
            FROM itens 
            WHERE codigo_sigma = ?
        ";  

        $parametros = [
            $codigo_sigma
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obter_dados_risco_1'){
        
        $sql = "
            SELECT sistema, numero, data_prevista2, etapa_atual 
            FROM cla_processos 
            WHERE data_prevista2 <> '' 
            AND data_prevista2 <> '0000-00-00' 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obter_dados_risco_2'){
        
        $sql = "
            SELECT id_etapa, etapa, prazo_fluxo_geral, prazo_fluxo_prorrogacao
            FROM cla_fluxo 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obter_estatisticas_risco_gerencia'){
        
        $sql = "
            SELECT
                risco, 
                count(*) AS quantidade
            FROM cla_processos
            WHERE id > 0
                AND etapa_atual not in ( 
                    'Concluído',
                    'Finalizado 01',
                    'Finalizado 02',
                    'Finalizado 03',
                    'Finalizado 04',
                    'Finalizado 05',
                    'Finalizado 06',
        			'Arquivado',
        			'Cancelado',
        			'Suspenso',
        			'Sobrestado'
                )
            AND gerencia = ?
            AND risco <> ''
            GROUP BY risco
        ";  

        $parametros = [
            $gerencia
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obter_estatisticas_risco_nivel'){
        
        if ($pca) {
            $filtros_sql [] = "AND pca = '$pca' ";
        }
        
        if ($tipo) {
            $filtros_sql [] = "AND sistema = '$tipo' ";
        }
        
        $sql = "
            SELECT
        	    gerencia, 
                count(*) AS quantidade
            FROM cla_processos
            WHERE id > 0
                AND etapa_atual not in ( 
                    'Concluído',
                    'Finalizado 01',
                    'Finalizado 02',
                    'Finalizado 03',
                    'Finalizado 04',
                    'Finalizado 05',
                    'Finalizado 06',
        			'Arquivado',
        			'Cancelado',
        			'Suspenso',
        			'Sobrestado'
                )
                AND risco = ?
                " . implode("\n", $filtros_sql) . "
                AND sistema in ( 'S', 'N' )
            GROUP BY gerencia
        ";  

        $parametros = [
            $valor
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obter_estatisticas_risco_nao_definido'){
        
        $sql = "
            SELECT
        	    gerencia, 
                count(*) AS quantidade
            FROM cla_processos
            WHERE id > 0
                AND etapa_atual not in ( 
                    'Concluído',
                    'Finalizado 01',
                    'Finalizado 02',
                    'Finalizado 03',
                    'Finalizado 04',
                    'Finalizado 05',
                    'Finalizado 06',
        			'Arquivado',
        			'Cancelado',
        			'Suspenso',
        			'Sobrestado'
                )
                AND risco = ''
            GROUP BY gerencia
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_processos_ultimo_alerta'){
        
        $sql = "
            SELECT 
                numero, carga
            FROM cla_processos
            WHERE sistema in (?)
        ";  

        $parametros = [
            $tipo
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    if($fluxo == 'obter_processos_licitatorios'){
        
        $sql = "
            select
                pca, 
                gerencia, 
                carga, 
                numero AS processo, 
                etapa_atual, 
                DATEDIFF(CURRENT_DATE,desde2) as tempo_decorrido, 
                IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
                IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
                sistema, 
                objeto, 
                pe, 
                finalizado, 
                desde2 as ultima_movimentacao,
                ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
                primeira_homologacao2 AS primeira_homologacao
            FROM cla_processos t1
            JOIN cla_fluxo as t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'S';
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    // Endpoint
    if($fluxo == 'obter_processos_alerta_dia'){
        
        $sql = "
            SELECT * 
            FROM cla_alerta_dia 
            WHERE dia = ?
        ";  

        $parametros = [
            $data
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'obter_usuarios_pendentes'){
        
        $sql = "
            SELECT * 
            FROM usuarios 
            WHERE permissao = 'N' 
            AND sistema = 'SIMP'
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'obter_data_ultimo_alerta'){
        
        $sql = "
            SELECT            
                dataa
            FROM cla_registros
            where acao LIKE '%alerta%'
            AND acao LIKE '%${tipo}%'
            order by dataa DESC
            LIMIT 1 OFFSET 0
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'obter_senhas'){
        
        $sql = "
            SELECT            
    	        login,
                senha
            FROM usuarios
            WHERE cargo <> ''
            AND sistema = 'SIMP'
            AND permissao = 'S'
            AND teste = 'N'
            ORDER BY login ASC
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'analisar_processo'){
        
        $sql = "
            UPDATE cla_processos SET 
                analisado = ?
            WHERE numero = ?
        ";  

        $parametros = [
            $valor,
            $processo
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'apagar_item_gam'){
        
        $sql = "
            DELETE FROM cla_itens2 
            WHERE id = ?
        ";  

        $parametros = [
            $id
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'obter_itens_gam'){
        
        $sql = "
            SELECT * 
            FROM cla_itens2
        ";  

        $parametros = [
            $id
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'obter_id_ultimo_item_gam'){
        
        $sql = "
            select max(id) AS ultimo 
            FROM cla_itens2 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_vencimento_ata'){
        
        $sql = "
            SELECT 
                SUM(CASE 
                        WHEN TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) > 0 
                         AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 30 
                        THEN 1 ELSE 0 
                    END) AS mes1,
            
                SUM(CASE 
                        WHEN TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 30
                         AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 60
                        THEN 1 ELSE 0 
                    END) AS mes2,
            
                SUM(CASE 
                        WHEN TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 60
                         AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 90
                        THEN 1 ELSE 0 
                    END) AS mes3,
            
                SUM(CASE 
                        WHEN TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 90
                         AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 120
                        THEN 1 ELSE 0 
                    END) AS mes4,
            
                SUM(CASE 
                        WHEN TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 120
                         AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 150
                        THEN 1 ELSE 0 
                    END) AS mes5,
            
                SUM(CASE 
                        WHEN TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 150
                        THEN 1 ELSE 0 
                    END) AS mes6
            
            FROM cla_itens2
            WHERE vencimento_ata_date IS NOT NULL
             AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) > 0;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_itens_gam_gerencia'){
        
        $sql = "
            SELECT 
                count(*) AS quantidade
            from cla_itens2
            group by categoria
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_itens_gam_atencao_basica'){
        
        $sql = "
            SELECT 
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'ATENÇÃO BÁSICA' AND preco is not null THEN 1 ELSE 0 END) AS h1,
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f1,
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d1,
            
            	SUM(CASE WHEN ano = '2024' AND realizacao_para = 'ATENÇÃO BÁSICA' AND preco is not null THEN 1 ELSE 0 END) AS h2,
            	SUM(CASE WHEN ano = '2024' AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f2,
                SUM(CASE WHEN ano = '2024' AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d2,
            
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'ATENÇÃO BÁSICA' AND preco is not null THEN 1 ELSE 0 END) AS h3,
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f3,
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d3
            	
            FROM cla_itens2
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_itens_gam_rede_hospitalar'){
        
        $sql = "
            SELECT 
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'REDE HOSPITALAR' AND preco is not null THEN 1 ELSE 0 END) AS h1,
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f1,
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d1,
            
            	SUM(CASE WHEN ano = '2024' AND realizacao_para = 'REDE HOSPITALAR' AND preco is not null THEN 1 ELSE 0 END) AS h2,
            	SUM(CASE WHEN ano = '2024' AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f2,
                SUM(CASE WHEN ano = '2024' AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d2,
            
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'REDE HOSPITALAR' AND preco is not null THEN 1 ELSE 0 END) AS h3,
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f3,
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d3
            	
            FROM cla_itens2
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_itens_gam_rede_e_atencao_basica'){
        
        $sql = "
            SELECT 
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND preco is not null THEN 1 ELSE 0 END) AS h1,
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f1,
            	SUM(CASE WHEN ano = '2023' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d1,
            
            	SUM(CASE WHEN ano = '2024' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND preco is not null THEN 1 ELSE 0 END) AS h2,
            	SUM(CASE WHEN ano = '2024' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f2,
                SUM(CASE WHEN ano = '2024' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d2,
            
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND preco is not null THEN 1 ELSE 0 END) AS h3,
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' THEN 1 ELSE 0 END) AS f3,
            	SUM(CASE WHEN ano = '2025' AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'DESERTO' THEN 1 ELSE 0 END) AS d3
            	
            FROM cla_itens2
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_itens_prorrogados'){
        
        $sql = "
            SELECT 
        		SUM(CASE WHEN t2.prorrogacao_item_status in (
        			'Prorrogado - Item vigente', 
        			'Empresa aceitou prorrogar o item', 
        		    'Item prorrogado em outra Ata'
        		) THEN 1 ELSE 0 END) AS prorrogados,
        		
        		SUM(CASE WHEN t2.prorrogacao_item_status not in (
        			'Prorrogado - Item vigente', 
        			'Empresa aceitou prorrogar o item', 
        		    'Item prorrogado em outra Ata'
        		) THEN 1 ELSE 0 END) AS nao_prorrogados
        		
            FROM cla_processos t1
            JOIN itens t2
            	ON t1.id = t2.id_processo_prorrogacao;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_estatisticas_atas_prorrogadas'){
        
        $sql = "
            SELECT 
              COUNT(DISTINCT CASE WHEN t2.prorrogacao_item_status IN (
                'Prorrogado - Item vigente', 
                'Empresa aceitou prorrogar o item', 
                'Item prorrogado em outra Ata'
              ) THEN t2.ata END) AS prorrogados,
            
              COUNT(DISTINCT CASE WHEN t2.prorrogacao_item_status NOT IN (
                'Prorrogado - Item vigente', 
                'Empresa aceitou prorrogar o item', 
                'Item prorrogado em outra Ata'
              ) THEN t2.ata END) AS nao_prorrogados
            FROM (
                SELECT DISTINCT id_processo_prorrogacao, ata, prorrogacao_item_status
                FROM itens
            ) t2
            JOIN cla_processos t1 ON t1.id = t2.id_processo_prorrogacao;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    // Endpoint
    if($fluxo == 'obter_estatisticas_negativas'){
        
        $sql = "
            SELECT 
            	t1.prorrogacao_item_status,
                count(*) AS quantidade
            FROM itens t1
            JOIN cla_processos t2
            	ON t1.id_processo_prorrogacao = t2.id
            GROUP BY t1.prorrogacao_item_status
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_processos_atrasados'){
        
        $sql = "
            SELECT 
				sistema,
				migradoSei,
                t1.numero AS processo, 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior - prazo_fluxo_geral) as dias_atraso,
                etapa_atual,
                desde2 AS ultima_movimentacao
            FROM cla_processos t1
            JOIN cla_fluxo t2 
                ON t1.etapa_atual = t2.etapa
            WHERE 
             (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_geral
            AND finalizado = 'N' 
            AND etapa_atual <> ''
            AND sistema in ( 'N', 'S' )
            ORDER BY 
            	sistema DESC,
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) DESC;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    // Endpoint
    if($fluxo == 'verificar_se_processo_existe'){
        
        $sql = "
            SELECT numero 
            FROM cla_processos 
            WHERE numero LIKE '%${processo}%'
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_processos_atrasados_licitatorios'){
        
        $sql = "
            SELECT 
                t1.numero AS processo, 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior - prazo_fluxo_geral) as dias_atraso,
                migradoSEI AS sistema,
                etapa_atual,
                desde2 AS ultima_movimentacao,
                carga AS atual_carga
            FROM cla_processos t1
            JOIN cla_fluxo t2 
                ON t1.etapa_atual = t2.etapa
            WHERE (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_geral
            AND finalizado = 'N' 
            AND sistema = 'S'
            AND etapa_atual <> ''
            ORDER BY 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) DESC;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == 'obter_processos_atrasados_prorrogacao'){
        
        $sql = "
            SELECT 
                t1.numero AS processo, 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior - prazo_fluxo_prorrogacao) as dias_atraso,
                migradoSEI AS sistema,
                etapa_atual,
                desde2 AS ultima_movimentacao,
                carga AS atual_carga
            FROM cla_processos t1
            JOIN cla_fluxo t2 
                ON t1.etapa_atual = t2.etapa
            WHERE (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_prorrogacao
            AND finalizado = 'N' 
            AND sistema = 'N'
            AND etapa_atual <> ''
            ORDER BY 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) DESC
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
if($fluxo == 'teste_alerta'){
    
    $lista_de_cargas_geral = [
        'S/IVISA-RIO/CTATS',
        'S/IVISA-RIO/CAD', 
        'S/SUBGERAL', 
        'S/SUBHUE', 
        'S/SUBPAV',
        'S/SUBG/CIL',
        'S/SUBG/CIL/GPL',
        'IPLANRIO',
        'S/SUBG/CDI/GAT',
        'S/SUBG/CDI',
        'S/IVISA-RIO'
    ];
    
    // =====================================================
    // Processos Licitatórios
    // =====================================================
    
    $adicionados = [] ;
    
    // 1. Busca as cargas que possuem processos atrasados
    $sql_cargas = "
        SELECT t1.carga, t3.email
        FROM cla_processos t1
        JOIN cla_fluxo t2 
            ON t1.etapa_atual = t2.etapa
        JOIN cla_cargas t3 
            ON t1.carga = t3.carga AND t3.email <> ''
        WHERE (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_geral
        AND prazo_fluxo_geral > 0 
        AND finalizado = 'N' 
        AND sistema = 'S'
        GROUP BY t1.carga, t3.email
    ";
    
    [$lista_cargas] = executar_sql($sql_cargas, [], $pdo);

    foreach($lista_cargas as $row_carga) {
        $carga_atual = $row_carga['carga'];
        $carga_original = $carga_atual ;
        $email_destino = $row_carga['email'];
        
        
        if (str_contains($carga_atual, 'S/IVISA-RIO/CTATS')) {
            $carga_atual = "S/IVISA-RIO/CTATS"; 
        }
        
        if (in_array($carga_atual, $adicionados)) {
            continue;
        }
        
        if (in_array($carga_atual, $lista_de_cargas_geral)) {
            // A query usa apenas o placeholder ?
            $tipo_pesquisa = "t1.carga LIKE ?"; 
            
            // O valor enviado ao banco já vai com as porcentagens
            $valor_pesquisa = "%" . $carga_atual . "%"; 
        } else {
            $tipo_pesquisa = "t1.carga = ?";
            $valor_pesquisa = $carga_atual;
        }

        // 2. Busca os PROCESSOS específicos desta carga
        $sql_processos = "
            SELECT 
                t1.numero AS processo, 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior - prazo_fluxo_geral) as dias_atraso,
                migradoSEI AS sistema,
                etapa_atual,
                desde2 AS ultima_movimentacao,
                carga AS atual_carga
            FROM cla_processos t1
            JOIN cla_fluxo t2 
                ON t1.etapa_atual = t2.etapa
            WHERE $tipo_pesquisa
            AND (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_geral
            AND finalizado = 'N' 
            AND sistema = 'S'
            AND etapa_atual <> ''
            ORDER BY 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) DESC
        ";
        
        [$processos] = executar_sql($sql_processos, [$valor_pesquisa], $pdo);
        
        $quantidade_processos = count($processos);

        // 3. Monta a lista de processos em HTML para o corpo do e-mail
        $tabela_processos = "<table cellpadding='0' cellspacing='0' border='0' style='width: 100%; max-width: 800px; border-collapse: collapse; font-family: Arial, sans-serif; margin: 20px 0; border: 1px solid #dddddd;'>";
        $tabela_processos .= "<thead><tr style='background-color: #f8f9fa;'>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Processo</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Etapa Atual</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Última Movimentação</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: center; font-size: 14px; color: #333; width: 120px;'>Dias de Atraso</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Carga Atual</th>";
        $tabela_processos .= "</tr></thead><tbody>";
        
        foreach($processos as $proc) {
            $num_processo = !empty($proc['processo']) ? $proc['processo'] : 'N/I';
            $etapa_atual = $proc['etapa_atual'] ?? '';
            $ultima_movimentacao = converter_data_database_para_normal ( $proc['ultima_movimentacao'] ?? '' );
            
            $atual_carga = $proc['atual_carga'] ?? '';
        
            $sistema = $proc['sistema'] ?? '';
            if($sistema == 'S'){
                $sistema = 'SEI' ;
            }
            else{
                $sistema = 'Processo RIO' ;
            }
            
            $tabela_processos .= "<tr>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$num_processo}</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$etapa_atual}</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$ultima_movimentacao}</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; text-align: center; font-size: 13px; color: #d9534f; font-weight: bold;'>{$proc['dias_atraso']} dias</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$atual_carga}</td>";
            $tabela_processos .= "</tr>";
        }
        
        $tabela_processos .= "</tbody></table>";

        // 4. Monta o corpo da mensagem
        $mensagem_final = "
            <p>Informamos que, conforme a RESOLUÇÃO SMS nº 6172/2024, que estabelece prazos no fluxograma dos processos licitatórios no âmbito da Secretaria Municipal de Saúde, todas as unidades e setores envolvidos deverão observar estritamente os prazos estipulados, visando aprimorar o monitoramento, controle e eficiência na tramitação.
A referida resolução tem como finalidade assegurar maior celeridade, transparência e previsibilidade na condução dos procedimentos licitatórios, evitando atrasos e promovendo a gestão eficiente dos recursos públicos.

A Gerência/Subsecretaria responsável deverá tramitar os processos e inserir corretamente as etapas correspondentes.
Orientamos que ao receberem os processos, seja realizada a conferência quanto a etapa registrada. Caso seja identificada a ausência de registro ou o preenchimento incorreto das informações, os autos deverão ser devolvidos, de forma imediata, ao setor responsável para que sejam adotadas as devidas providências visando à regularização.

Alertamos que o não cumprimento das diretrizes poderá comprometer o andamento adequado dos processos.

Observações:

• Caso os referidos processos já tenham sido devidamente movimentados, solicitamos a gentileza de desconsiderar a presente comunicação.

• Caso os processos apresentem ausência de etapas ou contenham informações inadequadas ou não pertinentes às etapas previstas, solicitamos a gentileza de nos comunicar para que sejam adotadas as providências cabíveis.

• Na hipótese de o processo administrativo deixar de tramitar por qualquer motivo: suspensão, cancelamento, arquivamento ou sobrestamento, deverá ser formalmente registrado a motivação em despacho fundamentado, acompanhada da respectiva “anotação” nos autos, conforme Tabela de Atividades. O processo deverá ser encaminhado à CLA para ciência e providência quanto ao registro no sistema.</p>
            <p>Segue a relação dos $quantidade_processos processos sob responsabilidade do setor <b>{$carga_original}</b>:</p>
            {$tabela_processos}
            <p>Atenciosamente,<br>Coordenadoria de Licitações e Aquisições</p>";

        // 5. Envia o e-mail individual para esta carga
        enviar_email([ 
            'destinatarios' => ['gabrieloazemvieira@gmail.com'], 
            'assunto'       => "Licitatórios Atrasados ( $carga_atual )", 
            'mensagem'      => $mensagem_final
        ]);
        
        $adicionados[] = $carga_atual;
    }
    
    // =====================================================
    // Processos de Prorrogação
    // =====================================================
    
    $adicionados = [] ;
    
    // 1. Busca as cargas que possuem processos atrasados
    $sql_cargas = "
        SELECT t1.carga, t3.email
        FROM cla_processos t1
        JOIN cla_fluxo t2 
            ON t1.etapa_atual = t2.etapa
        JOIN cla_cargas t3 
            ON t1.carga = t3.carga AND t3.email <> ''
        WHERE (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_geral
        AND prazo_fluxo_geral > 0 
        AND finalizado = 'N' 
        AND sistema = 'N'
        GROUP BY t1.carga, t3.email
    ";
    
    [$lista_cargas] = executar_sql($sql_cargas, [], $pdo);

    foreach($lista_cargas as $row_carga) {
        $carga_atual = $row_carga['carga'];
        $carga_original = $carga_atual ;
        $email_destino = $row_carga['email'];
        
        if (str_contains($carga_atual, 'S/IVISA-RIO/CTATS')) {
            $carga_atual = "S/IVISA-RIO/CTATS"; 
        }
        
        if (in_array($carga_atual, $adicionados)) {
            continue;
        }
        
        if (in_array($carga_atual, $lista_de_cargas_geral)) {
            // A query usa apenas o placeholder ?
            $tipo_pesquisa = "t1.carga LIKE ?"; 
            
            // O valor enviado ao banco já vai com as porcentagens
            $valor_pesquisa = "%" . $carga_atual . "%"; 
        } else {
            $tipo_pesquisa = "t1.carga = ?";
            $valor_pesquisa = $carga_atual;
        }

        // 2. Busca os PROCESSOS específicos desta carga
        $sql_processos = "
            SELECT 
                t1.numero AS processo, 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior - prazo_fluxo_prorrogacao) as dias_atraso,
                migradoSEI AS sistema,
                etapa_atual,
                desde2 AS ultima_movimentacao,
                carga AS atual_carga
            FROM cla_processos t1
            JOIN cla_fluxo t2 
                ON t1.etapa_atual = t2.etapa
            WHERE $tipo_pesquisa
            AND (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) > prazo_fluxo_prorrogacao
            AND finalizado = 'N' 
            AND sistema = 'N'
            AND etapa_atual <> ''
            ORDER BY 
                (DATEDIFF(CURRENT_DATE, desde2) + etapa_tempo_anterior) DESC
        ";
        
        [$processos] = executar_sql($sql_processos, [$valor_pesquisa], $pdo);
        
        $quantidade_processos = count($processos);

        // 3. Monta a lista de processos em HTML para o corpo do e-mail
        $tabela_processos = "<table cellpadding='0' cellspacing='0' border='0' style='width: 100%; max-width: 800px; border-collapse: collapse; font-family: Arial, sans-serif; margin: 20px 0; border: 1px solid #dddddd;'>";
        $tabela_processos .= "<thead><tr style='background-color: #f8f9fa;'>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Processo</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Etapa Atual</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Última Movimentação</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: center; font-size: 14px; color: #333; width: 120px;'>Dias de Atraso</th>";
        $tabela_processos .= "<th style='border: 1px solid #dddddd; padding: 12px; text-align: left; font-size: 14px; color: #333;'>Carga Atual</th>";
        $tabela_processos .= "</tr></thead><tbody>";
        
        foreach($processos as $proc) {
            $num_processo = !empty($proc['processo']) ? $proc['processo'] : 'N/I';
            $etapa_atual = $proc['etapa_atual'] ?? '';
            $atual_carga = $proc['atual_carga'] ?? '';
            $ultima_movimentacao = converter_data_database_para_normal ( $proc['ultima_movimentacao'] ?? '' );
        
            $sistema = $proc['sistema'] ?? '';
            if($sistema == 'S'){
                $sistema = 'SEI' ;
            }
            else{
                $sistema = 'Processo RIO' ;
            }
            
            $tabela_processos .= "<tr>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$num_processo}</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$etapa_atual}</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$ultima_movimentacao}</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; text-align: center; font-size: 13px; color: #d9534f; font-weight: bold;'>{$proc['dias_atraso']} dias</td>";
            $tabela_processos .= "<td style='border: 1px solid #dddddd; padding: 10px; font-size: 13px; color: #555;'>{$atual_carga}</td>";
            $tabela_processos .= "</tr>";
        }
        
        $tabela_processos .= "</tbody></table>";

        // 4. Monta o corpo da mensagem
        $mensagem_final = "
            <p>Informamos que, conforme a RESOLUÇÃO SMS nº 6172/2024, que estabelece prazos no fluxograma dos processos licitatórios no âmbito da Secretaria Municipal de Saúde, todas as unidades e setores envolvidos deverão observar estritamente os prazos estipulados, visando aprimorar o monitoramento, controle e eficiência na tramitação.
A referida resolução tem como finalidade assegurar maior celeridade, transparência e previsibilidade na condução dos procedimentos licitatórios, evitando atrasos e promovendo a gestão eficiente dos recursos públicos.

A Gerência/Subsecretaria responsável deverá tramitar os processos e inserir corretamente as etapas correspondentes.
Orientamos que ao receberem os processos, seja realizada a conferência quanto a etapa registrada. Caso seja identificada a ausência de registro ou o preenchimento incorreto das informações, os autos deverão ser devolvidos, de forma imediata, ao setor responsável para que sejam adotadas as devidas providências visando à regularização.

Alertamos que o não cumprimento das diretrizes poderá comprometer o andamento adequado dos processos.

Observações:

• Caso os referidos processos já tenham sido devidamente movimentados, solicitamos a gentileza de desconsiderar a presente comunicação.

• Caso os processos apresentem ausência de etapas ou contenham informações inadequadas ou não pertinentes às etapas previstas, solicitamos a gentileza de nos comunicar para que sejam adotadas as providências cabíveis.

• Na hipótese de o processo administrativo deixar de tramitar por qualquer motivo: suspensão, cancelamento, arquivamento ou sobrestamento, deverá ser formalmente registrado a motivação em despacho fundamentado, acompanhada da respectiva “anotação” nos autos, conforme Tabela de Atividades. O processo deverá ser encaminhado à CLA para ciência e providência quanto ao registro no sistema.</p>
            <p>Segue a relação dos $quantidade_processos processos sob responsabilidade do setor <b>{$carga_atual}</b>:</p>
            {$tabela_processos}
            <p>Atenciosamente,<br>Coordenadoria de Licitações e Aquisições</p>";

        // 5. Envia o e-mail individual para esta carga
        enviar_email([ 
            'destinatarios' => ['gabrieloazemvieira@gmail.com'], 
            'assunto'       => "Prorrogações Atrasadas ( $carga_atual )", 
            'mensagem'      => $mensagem_final
        ]);
        
        $adicionados[] = $carga_atual;
    }

    
}

if($fluxo == 'resetarDia'){
        $sql = "
            DELETE FROM cla_diario_oficial_atas
            WHERE data = ?
        ";
        
        $parametros = [
            $data
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    if($fluxo == 'adicionarAta'){
        $sql = "
            INSERT INTO cla_diario_oficial_atas(
                data, 
                tipo, 
                ata, 
                pregao, 
                processo, 
                objeto, 
                itens
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?
            )
        ";
        
        $parametros = [
            $data,
            $tipo,
            $ata,
            $pregao,
            $processo,
            $objeto,
            $itens
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo);
    }
    
    // Endpoint
    if($fluxo == 'atualizar_status_processo'){
        
        $sql = "
            SELECT
                t1.key_processo,
                t1.key_etapa,
                t2.finalizado
            FROM `cla_processo_etapas` t1
            join cla_fluxo t2
                on t1.key_etapa = t2.etapa
            AND t2.finalizado = 'S'
            GROUP BY key_processo;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );

        $lista_ids = [];
        foreach ($dados as $linha) {
            // Adicionamos aspas simples ao redor de cada ID
            // Exemplo: transforma SMS em 'SMS'
            $lista_ids[] = "'" . $linha['key_processo'] . "'";
        }

        // Agora o implode vai gerar: 'ABC', 'SMS', 'XYZ'
        $ids_string = implode(', ', $lista_ids);

        // O SQL final ficará: ... WHERE numero IN ('ABC', 'SMS', 'XYZ');
        $sql_update = "UPDATE cla_processos SET finalizou = 'S' WHERE numero IN ($ids_string);";

        [$dados] = executar_sql($sql_update, [], $pdo);
        
        $sql = "
            UPDATE `cla_processos` SET
            	status_processo = 'EM ANDAMENTO';
            
            UPDATE `cla_processos` SET
            	status_processo = 'CONCLUÍDO SEM HOMOLOGAÇÃO'
            where finalizou = 'S'
            and ( primeira_homologacao2 IS NOT NULL AND primeira_homologacao2 <> 0000-00-00  AND data_conclusao_total IS NOT NULL AND data_conclusao_total <> 0000-00-00 );
            
            UPDATE `cla_processos` SET
            	status_processo = 'CONCLUÍDO PARCIALMENTE'
            where ( primeira_homologacao2 IS NOT NULL AND primeira_homologacao2 <> 0000-00-00);
            
            UPDATE `cla_processos` SET
            	status_processo = 'CONCLUÍDO TOTAL'
            where ( data_conclusao_total IS NOT NULL AND data_conclusao_total <> 0000-00-00 );
            
            UPDATE `cla_processos` SET
            	status_processo = 'ARQUIVADO'
            where etapa_atual = 'ARQUIVADO'
            or etapa_atual = 'SUGERIDO ARQUIVAMENTO';
            
            UPDATE `cla_processos` SET
            	status_processo = 'SOBRESTADO'
            where etapa_atual = 'SOBRESTADO' 
            and ( ( primeira_homologacao2 IS NULL OR primeira_homologacao2 = 0000-00-00 )  AND ( data_conclusao_total IS NULL OR data_conclusao_total = 0000-00-00 )  ) ;
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );

    }
    
    // Endpoint
    if($fluxo == 'obter_processos_prorrogacao'){
        
        $sql = "
            SELECT 
                numero AS processo
            FROM cla_processos
            WHERE sistema = 'N';
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }
    
    // Endpoint
    if($fluxo == '123'){
        
        $sql = "
            SELECT 
        ";  

        $parametros = [
        ];
        
        [$dados] = executar_sql($sql, $parametros, $pdo );
    }

    // ==============================================================
    // Resultado
    // ==============================================================
    echo json_encode([
        "dados" => $dados,
        "total" => $total
    ]);
    
    // FECHA CONEXÃO COM O BANCO DE DADOS
    $pdo = null ; 
    $database = null ;
    exit ;

} catch (Throwable $e) {

    // FECHA CONEXÃO COM O BANCO DE DADOS
    $pdo = null ; 
    $database = null ;
    
    http_response_code(200);
    echo json_encode([
        "ok" => false,
        "tipo" => "SQL_ERROR",
        "mensagem" => "Erro ao inserir categoria",
        "detalhe" => $e->getMessage()
    ]);
}




?>
