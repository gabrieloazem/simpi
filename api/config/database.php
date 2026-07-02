<?php

class Database {
    private $host;
    private $db_name;
    private $username;
    private $password;
    private $conn;

    public function __construct() {
        $isLocal = ($_SERVER['HTTP_HOST'] === 'localhost' || $_SERVER['HTTP_HOST'] === '127.0.0.1');

        // Localhost
        if ($isLocal) {
            $this->host     = 'localhost';
            $this->username = 'root';
            $this->password = ''; 
            $this->db_name  = 'cla';

        // Intranet
        } else {
            $this->host     = 'dfd_mysql'; 
            $this->username = 'dfd_user';
            $this->password = 'byNC9019mLZx';
            $this->db_name  = 'cla';
        }
    }

    public function getConnection() {
        if ($this->conn === null) {
            try {
                $this->conn = new PDO(
                    "mysql:host={$this->host};dbname={$this->db_name};charset=utf8",
                    $this->username,
                    $this->password,
                    [
                        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                        PDO::ATTR_TIMEOUT => 5
                    ]
                );
            } catch (PDOException $e) {
                http_response_code(500);
                echo json_encode(["ok" => false, "mensagem" => "Erro de conexão"]);
                exit;
            }
        }
        return $this->conn;
    }
}

