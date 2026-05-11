#include <httplib.h>
#include <mysql_driver.h>
#include <mysql_connection.h>
#include <cppconn/statement.h>
#include <cppconn/prepared_statement.h>
#include <cppconn/resultset.h>
#include <cppconn/exception.h>
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <filesystem>
#include <nlohmann/json.hpp>

using json = nlohmann::json;
namespace fs = std::filesystem;

const char* DB_HOST = "localhost";
const int DB_PORT = 3306;
const char* DB_USER = "root";
const char* DB_PASS = "";
const char* DB_NAME = "skins";
const char* RESOURCES_DIR = "./resources";

sql::Connection* connectDB() {
    sql::mysql::MySQL_Driver* driver = sql::mysql::get_mysql_driver_instance();
    return driver->connect(DB_HOST, DB_USER, DB_PASS);
}

void initDatabase(sql::Connection* con) {
    try {
        std::unique_ptr<sql::Statement> stmt(con->createStatement());
        
        stmt->execute("CREATE DATABASE IF NOT EXISTS " + std::string(DB_NAME));
        stmt->execute("USE " + std::string(DB_NAME));
        
        stmt->execute(R"(
            CREATE TABLE IF NOT EXISTS skins (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                resource_path VARCHAR(255) NOT NULL
            )
        )");
        
        stmt->execute(R"(
            CREATE TABLE IF NOT EXISTS user_skins (
                user_id INT NOT NULL,
                skin_id INT NOT NULL,
                equipped BOOLEAN DEFAULT FALSE,
                PRIMARY KEY (user_id, skin_id),
                FOREIGN KEY (skin_id) REFERENCES skins(id)
            )
        )");
        
        std::unique_ptr<sql::ResultSet> res(stmt->executeQuery("SELECT COUNT(*) as cnt FROM skins"));
        res->next();
        if (res->getInt("cnt") == 0) {
            std::vector<std::pair<std::string, std::string>> defaultSkins = {
                {"默认皮肤", "default.png"},
                {"战士皮肤", "warrior.png"},
                {"法师皮肤", "mage.png"},
                {"刺客皮肤", "assassin.png"},
                {"传说皮肤", "legendary.png"}
            };
            
            std::unique_ptr<sql::PreparedStatement> pstmt(
                con->prepareStatement("INSERT INTO skins (name, resource_path) VALUES (?, ?)")
            );
            
            for (const auto& skin : defaultSkins) {
                pstmt->setString(1, skin.first);
                pstmt->setString(2, skin.second);
                pstmt->execute();
            }
        }
    } catch (sql::SQLException& e) {
        std::cerr << "Database init error: " << e.what() << std::endl;
    }
}

std::string getMimeType(const std::string& path) {
    size_t dot = path.find_last_of('.');
    if (dot == std::string::npos) return "application/octet-stream";
    std::string ext = path.substr(dot);
    if (ext == ".png") return "image/png";
    if (ext == ".jpg" || ext == ".jpeg") return "image/jpeg";
    if (ext == ".gif") return "image/gif";
    if (ext == ".webp") return "image/webp";
    return "application/octet-stream";
}

int main() {
    std::cout << "Starting Skin Preview Server..." << std::endl;
    
    try {
        std::unique_ptr<sql::Connection> con(connectDB());
        initDatabase(con.get());
        std::cout << "Database initialized successfully." << std::endl;
    } catch (sql::SQLException& e) {
        std::cerr << "Failed to connect to database: " << e.what() << std::endl;
        std::cerr << "Please make sure MySQL is running and credentials are correct." << std::endl;
        return 1;
    }
    
    httplib::Server svr;
    
    svr.set_base_dir("./resources");
    
    svr.set_default_headers({
        {"Access-Control-Allow-Origin", "*"},
        {"Access-Control-Allow-Methods", "GET, POST, OPTIONS"},
        {"Access-Control-Allow-Headers", "Content-Type"}
    });
    
    svr.Options("/api/.*", [](const httplib::Request&, httplib::Response& res) {
        res.status = 200;
    });
    
    svr.Get("/api/skins", [](const httplib::Request&, httplib::Response& res) {
        try {
            std::unique_ptr<sql::Connection> con(connectDB());
            con->setSchema(DB_NAME);
            
            std::unique_ptr<sql::Statement> stmt(con->createStatement());
            std::unique_ptr<sql::ResultSet> rs(stmt->executeQuery("SELECT id, name, resource_path FROM skins"));
            
            json skins = json::array();
            while (rs->next()) {
                skins.push_back({
                    {"id", rs->getInt("id")},
                    {"name", rs->getString("name")},
                    {"resource_path", rs->getString("resource_path")}
                });
            }
            
            res.set_content(skins.dump(), "application/json");
        } catch (std::exception& e) {
            res.status = 500;
            res.set_content(json{{"error", e.what()}}.dump(), "application/json");
        }
    });
    
    svr.Get("/api/skin/preview/(\\d+)", [](const httplib::Request& req, httplib::Response& res) {
        try {
            int skinId = std::stoi(req.matches[1]);
            
            std::unique_ptr<sql::Connection> con(connectDB());
            con->setSchema(DB_NAME);
            
            std::unique_ptr<sql::PreparedStatement> pstmt(
                con->prepareStatement("SELECT resource_path FROM skins WHERE id = ?")
            );
            pstmt->setInt(1, skinId);
            std::unique_ptr<sql::ResultSet> rs(pstmt->executeQuery());
            
            if (!rs->next()) {
                res.status = 404;
                res.set_content(json{{"error", "Skin not found"}}.dump(), "application/json");
                return;
            }
            
            std::string resourcePath = rs->getString("resource_path");
            std::string fullPath = std::string(RESOURCES_DIR) + "/" + resourcePath;
            
            if (!fs::exists(fullPath)) {
                res.status = 404;
                res.set_content(json{{"error", "Resource file not found"}}.dump(), "application/json");
                return;
            }
            
            std::ifstream file(fullPath, std::ios::binary);
            if (!file) {
                res.status = 500;
                res.set_content(json{{"error", "Cannot read file"}}.dump(), "application/json");
                return;
            }
            
            std::ostringstream oss;
            oss << file.rdbuf();
            std::string content = oss.str();
            
            res.set_content(content, getMimeType(resourcePath));
        } catch (std::exception& e) {
            res.status = 500;
            res.set_content(json{{"error", e.what()}}.dump(), "application/json");
        }
    });
    
    svr.Get("/api/user/(\\d+)/skins", [](const httplib::Request& req, httplib::Response& res) {
        try {
            int userId = std::stoi(req.matches[1]);
            
            std::unique_ptr<sql::Connection> con(connectDB());
            con->setSchema(DB_NAME);
            
            std::unique_ptr<sql::PreparedStatement> pstmt(con->prepareStatement(
                "SELECT s.id, s.name, s.resource_path, us.equipped "
                "FROM skins s "
                "LEFT JOIN user_skins us ON s.id = us.skin_id AND us.user_id = ?"
            ));
            pstmt->setInt(1, userId);
            std::unique_ptr<sql::ResultSet> rs(pstmt->executeQuery());
            
            json skins = json::array();
            while (rs->next()) {
                skins.push_back({
                    {"id", rs->getInt("id")},
                    {"name", rs->getString("name")},
                    {"resource_path", rs->getString("resource_path")},
                    {"owned", !rs->isNull("equipped")},
                    {"equipped", rs->isNull("equipped") ? false : rs->getBoolean("equipped")}
                });
            }
            
            res.set_content(skins.dump(), "application/json");
        } catch (std::exception& e) {
            res.status = 500;
            res.set_content(json{{"error", e.what()}}.dump(), "application/json");
        }
    });
    
    svr.Post("/api/skin/equip", [](const httplib::Request& req, httplib::Response& res) {
        try {
            json body = json::parse(req.body);
            int userId = body.value("user_id", 1);
            int skinId = body.value("skin_id", 0);
            
            std::unique_ptr<sql::Connection> con(connectDB());
            con->setSchema(DB_NAME);
            con->setAutoCommit(false);
            
            std::unique_ptr<sql::PreparedStatement> pstmt(con->prepareStatement(
                "SELECT name FROM skins WHERE id = ?"
            ));
            pstmt->setInt(1, skinId);
            std::unique_ptr<sql::ResultSet> rs(pstmt->executeQuery());
            
            if (!rs->next()) {
                res.status = 404;
                res.set_content(json{{"error", "Skin not found"}}.dump(), "application/json");
                con->rollback();
                return;
            }
            std::string skinName = rs->getString("name");
            
            std::unique_ptr<sql::PreparedStatement> resetStmt(con->prepareStatement(
                "UPDATE user_skins SET equipped = FALSE WHERE user_id = ?"
            ));
            resetStmt->setInt(1, userId);
            resetStmt->execute();
            
            std::unique_ptr<sql::PreparedStatement> checkStmt(con->prepareStatement(
                "SELECT user_id FROM user_skins WHERE user_id = ? AND skin_id = ?"
            ));
            checkStmt->setInt(1, userId);
            checkStmt->setInt(2, skinId);
            std::unique_ptr<sql::ResultSet> checkRs(checkStmt->executeQuery());
            
            if (checkRs->next()) {
                std::unique_ptr<sql::PreparedStatement> updateStmt(con->prepareStatement(
                    "UPDATE user_skins SET equipped = TRUE WHERE user_id = ? AND skin_id = ?"
                ));
                updateStmt->setInt(1, userId);
                updateStmt->setInt(2, skinId);
                updateStmt->execute();
            } else {
                std::unique_ptr<sql::PreparedStatement> insertStmt(con->prepareStatement(
                    "INSERT INTO user_skins (user_id, skin_id, equipped) VALUES (?, ?, TRUE)"
                ));
                insertStmt->setInt(1, userId);
                insertStmt->setInt(2, skinId);
                insertStmt->execute();
            }
            
            con->commit();
            
            res.set_content(json{
                {"success", true},
                {"message", "Skin equipped successfully"},
                {"skin_id", skinId},
                {"skin_name", skinName}
            }.dump(), "application/json");
        } catch (std::exception& e) {
            res.status = 500;
            res.set_content(json{{"error", e.what()}}.dump(), "application/json");
        }
    });
    
    const int port = 8080;
    std::cout << "Server running on http://localhost:" << port << std::endl;
    std::cout << "API endpoints:" << std::endl;
    std::cout << "  GET  /api/skins              - List all skins" << std::endl;
    std::cout << "  GET  /api/skin/preview/{id}  - Get skin image" << std::endl;
    std::cout << "  GET  /api/user/{id}/skins    - Get user skins" << std::endl;
    std::cout << "  POST /api/skin/equip         - Equip skin" << std::endl;
    
    svr.listen("localhost", port);
    
    return 0;
}
