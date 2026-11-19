import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import "../Assets/Styles/WelcomePage.css";

const WelcomePage = () => {
  const navigate = useNavigate();
  const userRole = localStorage.getItem("userRole");

  useEffect(() => {
    if (userRole !== "superadmin" && userRole !== "seller") {
      navigate("/");
    }
  }, [userRole, navigate]);

  if (userRole !== "superadmin" && userRole !== "seller") {
    return null;
  }

  return (
    <>
      <div className='box'>
        <h3>Tekisky Mart <br />  DashBoard</h3>
      </div>
    </>
  );
};

export default WelcomePage;