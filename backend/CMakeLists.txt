cmake_minimum_required(VERSION 3.15)
project(SkinPreviewServer)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include(FetchContent)

FetchContent_Declare(
    httplib
    GIT_REPOSITORY https://github.com/yhirose/cpp-httplib.git
    GIT_TAG v0.14.0
)
FetchContent_MakeAvailable(httplib)

FetchContent_Declare(
    mysqlcppconn
    GIT_REPOSITORY https://github.com/mysql/mysql-connector-cpp.git
    GIT_TAG 8.4.0
)
FetchContent_MakeAvailable(mysqlcppconn)

FetchContent_Declare(
    nlohmann_json
    GIT_REPOSITORY https://github.com/nlohmann/json.git
    GIT_TAG v3.11.3
)
FetchContent_MakeAvailable(nlohmann_json)

add_executable(skin_server src/main.cpp)

target_link_libraries(skin_server PRIVATE
    httplib::httplib
    mysqlcppconn
    nlohmann_json::nlohmann_json
)

target_include_directories(skin_server PRIVATE ${CMAKE_SOURCE_DIR})

if(WIN32)
    target_compile_definitions(skin_server PRIVATE _CRT_SECURE_NO_WARNINGS)
endif()
